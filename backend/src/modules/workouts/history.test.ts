import request from 'supertest';
import { sql } from 'drizzle-orm';
import type { Exercise, WorkoutSide } from '@nee3/shared-types';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { createUser } from '../../db/users';
import { createApp } from '../../app';
import { strongliftsPlan } from './strongliftsPlan';

// Intent (the captain, on AETE-33's plan card): a past workouts page of cards, newest first, one
// per finished workout, each line an exercise with its weight and the reps of each set, one-side
// sets showing L and R; and each exercise's weight by date.
describe('workout history routes (integration)', () => {
  let alice: ReturnType<typeof request.agent>;
  let bob: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    await runMigrations();
    await db.execute(sql`TRUNCATE TABLE users RESTART IDENTITY CASCADE`);
    await createUser('alice', 'alice@example.com', 'secret123');
    await createUser('bob', 'bob@example.com', 'secret123');
    alice = request.agent(createApp());
    await alice.post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
    bob = request.agent(createApp());
    await bob.post('/api/auth/login').send({ username: 'bob', password: 'secret123' });
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE TABLE routines, exercises, workouts RESTART IDENTITY CASCADE`);
  });

  afterAll(async () => {
    await pool.end();
  });

  let tick = 0;
  const logSet = (
    workoutId: string,
    routineId: number | null,
    exercise: Exercise,
    setNumber: number,
    reps: number | null,
    side: WorkoutSide = 'both',
    startedAt = '2026-12-20T10:00:00.000Z',
  ) =>
    alice.put('/api/workouts/sets').send({
      clientId: `set-${workoutId}-${exercise.id}-${setNumber}-${side}`,
      workout: { clientId: workoutId, routineId, startedAt },
      exerciseId: exercise.id,
      setNumber,
      side,
      reps,
      weight: exercise.weight,
      loggedAt: new Date(Date.UTC(2026, 11, 20, 10, 0, (tick += 1))).toISOString(),
    });

  const loadPlan = async () => {
    const res = await alice.post('/api/workouts/plan/import').send(strongliftsPlan);
    return res.body.plan as {
      exercises: Exercise[];
      routines: { id: number; name: string }[];
    };
  };
  const named = (plan: { exercises: Exercise[] }, name: string) =>
    plan.exercises.find((e) => e.name === name) as Exercise;

  const doWorkout = async (
    id: string,
    routineId: number,
    exercise: Exercise,
    reps: (number | null)[],
  ) => {
    for (const [i, count] of reps.entries()) await logSet(id, routineId, exercise, i + 1, count);
    await alice.post(`/api/workouts/sessions/${id}/finish`).send({});
  };

  it('lists finished workouts newest first, each line an exercise with weight and reps', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number; name: string };
    await doWorkout('workout-h-1', routine.id, named(plan, 'Bench press'), [5, 5, 5, 5, 5]);
    // The first workout raised the bench to 50 lb; the second is done at that weight.
    const raised = { ...named(plan, 'Bench press'), weight: 50 };
    await doWorkout('workout-h-2', routine.id, raised, [5, 5, 5, 5, 4]);

    const res = await alice.get('/api/workouts/history');
    expect(res.status).toBe(200);
    expect(res.body.workouts.map((w: { clientId: string }) => w.clientId)).toEqual([
      'workout-h-2',
      'workout-h-1',
    ]);
    expect(res.body.workouts[0]).toMatchObject({
      routineName: 'Workout A',
      lines: [
        {
          name: 'Bench press',
          sets: [5, 5, 5, 5, 4].map((reps) => ({ side: 'both', reps, weight: 50 })),
        },
      ],
    });
    expect(res.body.workouts[1].lines[0].sets[0]).toMatchObject({ weight: 45 });
  });

  it('leaves out an open workout, an emptied set and another user’s workouts', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    await logSet('workout-open-1', routine.id, bench, 1, 5);
    await doWorkout('workout-done-1', routine.id, bench, [5, 5, null]);

    const mine = await alice.get('/api/workouts/history');
    expect(mine.body.workouts.map((w: { clientId: string }) => w.clientId)).toEqual([
      'workout-done-1',
    ]);
    expect(mine.body.workouts[0].lines[0].sets).toHaveLength(2);
    const theirs = await bob.get('/api/workouts/history');
    expect(theirs.body.workouts).toEqual([]);
  });

  it('lists a one-side exercise as its left sets, then its right sets', async () => {
    const plan = await loadPlan();
    const created = await alice.post('/api/workouts/exercises').send({
      name: 'Copenhagen plank',
      kind: 'hold',
      sets: 2,
      setsRight: 3,
      oneSideAtATime: true,
      range: { min: 30, max: 30 },
    });
    const plank = (created.body.plan.exercises as Exercise[]).find(
      (e) => e.name === 'Copenhagen plank',
    ) as Exercise;
    const routine = plan.routines[0] as { id: number };
    const halves: [number, WorkoutSide, number][] = [
      [1, 'left', 30],
      [1, 'right', 31],
      [2, 'left', 32],
      [2, 'right', 33],
      [3, 'right', 34],
    ];
    for (const [setNumber, side, seconds] of halves) {
      const r = await logSet('workout-side-1', routine.id, plank, setNumber, seconds, side);
      expect(r.status).toBe(204);
    }
    await alice.post('/api/workouts/sessions/workout-side-1/finish').send({});

    const res = await alice.get('/api/workouts/history');
    expect(res.body.workouts[0].lines[0]).toMatchObject({
      name: 'Copenhagen plank',
      sets: [
        { side: 'left', reps: 30, weight: null },
        { side: 'left', reps: 32, weight: null },
        { side: 'right', reps: 31, weight: null },
        { side: 'right', reps: 33, weight: null },
        { side: 'right', reps: 34, weight: null },
      ],
    });
  });

  it('gives an exercise’s weight by finished workout, newest first, once each', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    await doWorkout('workout-w-1', routine.id, bench, [5, 5, 5, 5, 5]);
    await doWorkout('workout-w-2', routine.id, { ...bench, weight: 50 }, [5, 5, 5, 5, 5]);
    await logSet('workout-w-open', routine.id, { ...bench, weight: 55 }, 1, 5);

    const res = await alice.get(`/api/workouts/exercises/${bench.id}/weights`);
    expect(res.status).toBe(200);
    expect(res.body.entries.map((e: { weights: number[] }) => e.weights)).toEqual([[50], [45]]);
    const other = await bob.get(`/api/workouts/exercises/${bench.id}/weights`);
    expect(other.body.entries).toEqual([]);
  });

  // AETE-91 (the captain): each exercise's progress as a graph, one point per finished workout.
  it('gives an exercise’s done sets by finished workout, oldest first', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    await doWorkout('workout-p-1', routine.id, bench, [5, 5, 5, 5, null]);
    await doWorkout('workout-p-2', routine.id, { ...bench, weight: 50 }, [5, 5, 5, 5, 5]);
    await logSet('workout-p-open', routine.id, { ...bench, weight: 55 }, 1, 5);

    const res = await alice.get(`/api/workouts/exercises/${bench.id}/progress`);
    expect(res.status).toBe(200);
    expect(res.body.entries.map((e: { clientId: string }) => e.clientId)).toEqual([
      'workout-p-1',
      'workout-p-2',
    ]);
    expect(res.body.entries[0].sets).toEqual(
      [5, 5, 5, 5].map((reps) => ({ side: 'both', reps, weight: 45 })),
    );
    expect(res.body.entries[1].sets).toHaveLength(5);
    expect(res.body.entries[1].sets[0]).toMatchObject({ weight: 50 });
    const other = await bob.get(`/api/workouts/exercises/${bench.id}/progress`);
    expect(other.body.entries).toEqual([]);
    expect((await alice.get('/api/workouts/exercises/zero/progress')).status).toBe(404);
  });

  it('carries each-hand dumbbells and bodyweight reps lines', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const made = async (input: Record<string, unknown>) => {
      const res = await alice.post('/api/workouts/exercises').send({ sets: 3, ...input });
      return (res.body.plan.exercises as Exercise[]).find((e) => e.name === input.name) as Exercise;
    };
    const dumbbell = await made({
      name: 'Incline dumbbell press',
      kind: 'weight and reps',
      range: { min: 8, max: 8 },
      weight: 50,
      weightIsEach: true,
    });
    const pullUp = await made({ name: 'Pull-up', kind: 'reps', range: { min: 5, max: 5 } });
    await logSet('workout-each-1', routine.id, dumbbell, 1, 8);
    await logSet('workout-each-1', routine.id, pullUp, 1, 6);
    await alice.post('/api/workouts/sessions/workout-each-1/finish').send({});

    const lines = (await alice.get('/api/workouts/history')).body.workouts[0].lines;
    expect(lines[0]).toMatchObject({ weightIsEach: true, kind: 'weight and reps' });
    expect(lines[0].sets[0].weight).toBe(50);
    expect(lines[1]).toMatchObject({ weightIsEach: false, kind: 'reps' });
    expect(lines[1].sets[0].weight).toBeNull();
  });

  // Intent (AETE-60): a workout whose lift was changed part-way lists each weight of the day.
  it('carries each set’s weight and lists every weight of the day in the order done', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    for (const [i, weight] of [200, 200, 185, 185, 200].entries()) {
      await logSet('workout-mixed-1', routine.id, { ...bench, weight }, i + 1, 5);
    }
    await alice.post('/api/workouts/sessions/workout-mixed-1/finish').send({});

    const card = (await alice.get('/api/workouts/history')).body.workouts[0];
    expect(card.lines[0].sets.map((set: { weight: number }) => set.weight)).toEqual([
      200, 200, 185, 185, 200,
    ]);
    const entries = (await alice.get(`/api/workouts/exercises/${bench.id}/weights`)).body.entries;
    expect(entries[0].weights).toEqual([200, 185]);
  });

  // Intent (bug fix): past workouts read "undefined lb" on every line in a client opened before
  // per-set weights, which the service worker keeps running until the app is closed. That client
  // reads a weight on each history line and each weight-by-date entry.
  it('keeps the weight a client from before per-set weights reads', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    const created = await alice.post('/api/workouts/exercises').send({
      name: 'Pull-up',
      kind: 'reps',
      sets: 1,
      range: { min: 5, max: 8 },
    });
    const pullUp = (created.body.plan.exercises as Exercise[]).find(
      (e) => e.name === 'Pull-up',
    ) as Exercise;
    await logSet('workout-older-1', routine.id, bench, 1, 5);
    await logSet('workout-older-1', routine.id, pullUp, 1, 8);
    await alice.post('/api/workouts/sessions/workout-older-1/finish').send({});

    const lines = (await alice.get('/api/workouts/history')).body.workouts[0].lines;
    expect(lines.map((line: { weight: number | null }) => line.weight)).toEqual([45, null]);
    const entries = (await alice.get(`/api/workouts/exercises/${bench.id}/weights`)).body.entries;
    expect(entries[0].weight).toBe(45);
  });

  it('dates and orders a workout by when it began, not when it was finished', async () => {
    const plan = await loadPlan();
    const routine = plan.routines[0] as { id: number };
    const bench = named(plan, 'Bench press');
    // Began on the 20th but left open; finished after the workout that began on the 21st.
    await logSet('workout-late-1', routine.id, bench, 1, 5, 'both', '2026-12-20T10:00:00.000Z');
    await logSet('workout-early-1', routine.id, bench, 1, 5, 'both', '2026-12-21T10:00:00.000Z');
    await alice.post('/api/workouts/sessions/workout-early-1/finish').send({});
    await alice.post('/api/workouts/sessions/workout-late-1/finish').send({});

    const cards = (await alice.get('/api/workouts/history')).body.workouts;
    expect(cards.map((w: { clientId: string }) => w.clientId)).toEqual([
      'workout-early-1',
      'workout-late-1',
    ]);
    expect(cards[1].startedAt).toBe('2026-12-20T10:00:00.000Z');
    const weights = (await alice.get(`/api/workouts/exercises/${bench.id}/weights`)).body.entries;
    expect(weights.map((e: { startedAt: string }) => e.startedAt)).toEqual([
      '2026-12-21T10:00:00.000Z',
      '2026-12-20T10:00:00.000Z',
    ]);
  });

  it('refuses history without a login', async () => {
    expect((await request(createApp()).get('/api/workouts/history')).status).toBe(401);
  });
});
