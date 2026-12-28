import request from 'supertest';
import { eq, sql } from 'drizzle-orm';
import type { Exercise, WorkoutSetRequest } from '@nee3/shared-types';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { exercises } from '../../db/schema';
import { createUser } from '../../db/users';
import { createApp } from '../../app';
import { strongliftsPlan } from './strongliftsPlan';

// Intent: a weight goes up only when every set of the
// finished workout reached the top of its range; sets are saved once however often the phone
// resends them.
describe('workout logging routes (integration)', () => {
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

  const loadPlan = async () => {
    const res = await alice.post('/api/workouts/plan/import').send(strongliftsPlan);
    return res.body.plan as {
      exercises: Exercise[];
      routines: { id: number; name: string; slots: { id: number; exerciseId: number }[] }[];
    };
  };

  let counter = 0;
  const logSet = (
    agent: ReturnType<typeof request.agent>,
    workoutId: string,
    exercise: Exercise,
    setNumber: number,
    reps: number | null,
    extra: Partial<WorkoutSetRequest> = {},
  ) =>
    agent.put('/api/workouts/sets').send({
      clientId: `set-${exercise.id}-${setNumber}-${workoutId}`,
      workout: { clientId: workoutId, routineId: null, startedAt: '2026-12-20T10:00:00.000Z' },
      exerciseId: exercise.id,
      setNumber,
      side: 'both',
      reps,
      weight: exercise.weight,
      loggedAt: new Date(Date.UTC(2026, 11, 20, 10, 0, (counter += 1))).toISOString(),
      ...extra,
    });

  const bench = (plan: { exercises: Exercise[] }) =>
    plan.exercises.find((e) => e.name === 'Bench press') as Exercise;

  const weightOf = async (name: string): Promise<number | null> => {
    const res = await alice.get('/api/workouts/plan');
    return (res.body.plan.exercises as Exercise[]).find((e) => e.name === name)?.weight ?? null;
  };

  const workoutWith = async (id: string, exercise: Exercise, reps: (number | null)[]) => {
    for (const [i, count] of reps.entries()) {
      expect((await logSet(alice, id, exercise, i + 1, count)).status).toBe(204);
    }
  };

  it('adds 5 lb after a workout where every set reached the top', async () => {
    const plan = await loadPlan();
    await workoutWith('workout-top-1', bench(plan), [5, 5, 5, 5, 5]);
    const res = await alice.post('/api/workouts/sessions/workout-top-1/finish').send({});
    expect(res.status).toBe(200);
    expect(res.body.lines).toEqual([
      expect.objectContaining({ name: 'Bench press', outcome: 'up', weight: 45, nextWeight: 50 }),
    ]);
    expect(await weightOf('Bench press')).toBe(50);
  });

  it('keeps the weight when one set was a rep short', async () => {
    const plan = await loadPlan();
    await workoutWith('workout-short-1', bench(plan), [5, 5, 5, 5, 4]);
    await alice.post('/api/workouts/sessions/workout-short-1/finish').send({});
    expect(await weightOf('Bench press')).toBe(45);
  });

  it('keeps the weight when a set was left empty', async () => {
    const plan = await loadPlan();
    await workoutWith('workout-empty-1', bench(plan), [5, 5, 5, 5, null]);
    const summary = await alice.get('/api/workouts/sessions/workout-empty-1/summary');
    expect(summary.body.lines[0].sets.at(-1)).toEqual({ side: 'both', reps: null, weight: null });
    await alice.post('/api/workouts/sessions/workout-empty-1/finish').send({});
    expect(await weightOf('Bench press')).toBe(45);
  });

  it('takes 10% off, rounded to 5 lb, after three short workouts in a row', async () => {
    const plan = await loadPlan();
    await alice.patch(`/api/workouts/exercises/${bench(plan).id}`).send({ weight: 145 });
    for (const id of ['workout-a-1', 'workout-a-2']) {
      await workoutWith(id, { ...bench(plan), weight: 145 }, [5, 5, 4]);
      await alice.post(`/api/workouts/sessions/${id}/finish`).send({});
    }
    expect(await weightOf('Bench press')).toBe(145);
    await workoutWith('workout-a-3', { ...bench(plan), weight: 145 }, [5, 5, 4]);
    await alice.post('/api/workouts/sessions/workout-a-3/finish').send({});
    expect(await weightOf('Bench press')).toBe(130);
  });

  it('does not count a workout that never touched the lift as a short one', async () => {
    const plan = await loadPlan();
    await alice.patch(`/api/workouts/exercises/${bench(plan).id}`).send({ weight: 145 });
    const squat = plan.exercises.find((e) => e.name === 'Squat') as Exercise;
    for (const id of ['workout-b-1', 'workout-b-2', 'workout-b-3']) {
      await workoutWith(id, squat, [5, 5, 5, 5, 5]);
      await alice.post(`/api/workouts/sessions/${id}/finish`).send({});
    }
    expect(await weightOf('Bench press')).toBe(145);
  });

  it('applies a finish once, so a resent finish cannot raise the weight twice', async () => {
    const plan = await loadPlan();
    await workoutWith('workout-once-1', bench(plan), [5, 5, 5, 5, 5]);
    await alice.post('/api/workouts/sessions/workout-once-1/finish').send({});
    const again = await alice.post('/api/workouts/sessions/workout-once-1/finish').send({});
    expect(again.status).toBe(200);
    expect(await weightOf('Bench press')).toBe(50);
  });

  it('leaves a lift that does not go up on its own to the user', async () => {
    const plan = await loadPlan();
    const lift = bench(plan);
    await alice.patch(`/api/workouts/exercises/${lift.id}`).send({ goesUpOnItsOwn: false });
    await workoutWith('workout-manual-1', lift, [5, 5, 5, 5, 5]);
    const summary = await alice.get('/api/workouts/sessions/workout-manual-1/summary');
    expect(summary.body.lines[0]).toMatchObject({ outcome: 'add-load', nextWeight: 45 });
    await alice
      .post('/api/workouts/sessions/workout-manual-1/finish')
      .send({ newWeights: { [lift.id]: 60 } });
    expect(await weightOf('Bench press')).toBe(60);
  });

  // Intent (AETE-60): next time starts from the weight lifted today, the last set in set order.
  it('runs the rule on the weight lifted today and clears the short count', async () => {
    const plan = await loadPlan();
    const lift = bench(plan);
    await alice.patch(`/api/workouts/exercises/${lift.id}`).send({ weight: 200 });
    // Two sets at the plan's 200 lb, then the last three at 185 lb, one a rep short.
    for (const [i, reps] of [5, 5, 5, 5, 4].entries()) {
      await logSet(alice, 'workout-today-1', lift, i + 1, reps, { weight: i < 2 ? 200 : 185 });
    }
    const summary = await alice.get('/api/workouts/sessions/workout-today-1/summary');
    expect(summary.body.lines[0]).toMatchObject({
      weight: 185,
      planWeight: 200,
      outcome: 'kept',
      nextWeight: 185,
    });
    await alice.post('/api/workouts/sessions/workout-today-1/finish').send({});
    expect(await weightOf('Bench press')).toBe(185);
    const [saved] = await db.select().from(exercises).where(eq(exercises.id, lift.id));
    expect(saved?.shortWorkoutsInARow).toBe(0);
  });

  it('adds 5 lb to today’s weight when every set reached the top at another weight', async () => {
    const plan = await loadPlan();
    const lift = bench(plan);
    await alice.patch(`/api/workouts/exercises/${lift.id}`).send({ weight: 200 });
    for (let i = 1; i <= 5; i += 1) {
      await logSet(alice, 'workout-today-2', lift, i, 5, { weight: 185 });
    }
    await alice.post('/api/workouts/sessions/workout-today-2/finish').send({});
    expect(await weightOf('Bench press')).toBe(190);
  });

  it('saves a set once however often it is sent, and keeps the newest change', async () => {
    const plan = await loadPlan();
    const lift = bench(plan);
    const first = { loggedAt: '2026-12-20T10:05:00.000Z' };
    await logSet(alice, 'workout-dupe-1', lift, 1, 5, first);
    await logSet(alice, 'workout-dupe-1', lift, 1, 5, first);
    await logSet(alice, 'workout-dupe-1', lift, 1, 3, { loggedAt: '2026-12-20T10:06:00.000Z' });
    // The older resend of the first tap arrives last.
    await logSet(alice, 'workout-dupe-1', lift, 1, 5, first);
    const state = await alice.get('/api/workouts/state');
    expect(state.body.open.sets).toEqual([expect.objectContaining({ setNumber: 1, reps: 3 })]);
  });

  it('does not bring back a set that was emptied when an older resend arrives', async () => {
    const plan = await loadPlan();
    const lift = bench(plan);
    await logSet(alice, 'workout-clear-1', lift, 1, 5, { loggedAt: '2026-12-20T10:05:00.000Z' });
    await logSet(alice, 'workout-clear-1', lift, 1, null, { loggedAt: '2026-12-20T10:06:00.000Z' });
    await logSet(alice, 'workout-clear-1', lift, 1, 5, { loggedAt: '2026-12-20T10:05:00.000Z' });
    const state = await alice.get('/api/workouts/state');
    expect(state.body.open.sets).toEqual([]);
  });

  it('refuses another user’s exercise and malformed sets', async () => {
    const plan = await loadPlan();
    expect((await logSet(bob, 'workout-bob-1', bench(plan), 1, 5)).status).toBe(404);
    expect((await logSet(alice, 'workout-bad-1', bench(plan), 1, 0)).status).toBe(400);
    expect(
      (await logSet(alice, 'workout-bad-1', bench(plan), 1, 5, { side: 'up' as never })).status,
    ).toBe(400);
    expect((await logSet(alice, 'short', bench(plan), 1, 5, { clientId: 'x' })).status).toBe(400);
  });

  it('turns the next routine and the open workout into state', async () => {
    const plan = await loadPlan();
    const [a, b] = plan.routines;
    const first = await alice.get('/api/workouts/state');
    expect(first.body).toMatchObject({ nextRoutineId: a?.id, open: null });
    await logSet(alice, 'workout-state-1', bench(plan), 1, 5, {
      workout: {
        clientId: 'workout-state-1',
        routineId: a?.id ?? null,
        startedAt: '2026-12-20T10:00:00.000Z',
      },
    });
    const open = await alice.get('/api/workouts/state');
    expect(open.body.open).toMatchObject({ clientId: 'workout-state-1', routineId: a?.id });
    await alice.post('/api/workouts/sessions/workout-state-1/finish').send({});
    const after = await alice.get('/api/workouts/state');
    expect(after.body).toMatchObject({ nextRoutineId: b?.id, open: null });
    await logSet(alice, 'workout-state-2', bench(plan), 1, 5, {
      workout: {
        clientId: 'workout-state-2',
        routineId: b?.id ?? null,
        startedAt: '2026-12-21T10:00:00.000Z',
      },
    });
    await alice.post('/api/workouts/sessions/workout-state-2/finish').send({});
    expect((await alice.get('/api/workouts/state')).body.nextRoutineId).toBe(a?.id);
  });

  it('discards a workout with its sets', async () => {
    const plan = await loadPlan();
    await logSet(alice, 'workout-drop-1', bench(plan), 1, 5);
    expect((await alice.delete('/api/workouts/sessions/workout-drop-1')).status).toBe(204);
    expect((await alice.get('/api/workouts/state')).body.open).toBeNull();
    expect((await alice.delete('/api/workouts/sessions/workout-drop-1')).status).toBe(404);
  });

  it('requires a session', async () => {
    expect((await request(createApp()).get('/api/workouts/state')).status).toBe(401);
  });
});
