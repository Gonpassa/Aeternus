import request from 'supertest';
import { sql } from 'drizzle-orm';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { createUser } from '../../db/users';
import { createApp } from '../../app';
import { strongliftsPlan } from './strongliftsPlan';

describe('workouts routes (integration)', () => {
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
    await db.execute(sql`TRUNCATE TABLE routines, exercises RESTART IDENTITY CASCADE`);
  });

  afterAll(async () => {
    await pool.end();
  });

  const squat = {
    name: 'Squat',
    kind: 'weight and reps',
    sets: 5,
    range: { min: 5, max: 5 },
    weight: 45,
    goesUpOnItsOwn: true,
  };

  it('requires a session', async () => {
    expect((await request(createApp()).get('/api/workouts/plan')).status).toBe(401);
  });

  it('starts with an empty plan', async () => {
    const res = await alice.get('/api/workouts/plan');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ plan: { exercises: [], routines: [] } });
  });

  it('adds an exercise and reads back its weight as a number', async () => {
    const res = await alice.post('/api/workouts/exercises').send(squat);
    expect(res.status).toBe(201);
    expect(res.body.plan.exercises[0]).toMatchObject({
      name: 'Squat',
      weight: 45,
      goesUpOnItsOwn: true,
      oneSideAtATime: false,
      setsRight: null,
    });
  });

  it('keeps a null weight null, to be asked the first time', async () => {
    const res = await alice.post('/api/workouts/exercises').send({ ...squat, weight: null });
    expect(res.body.plan.exercises[0].weight).toBeNull();
  });

  it('edits sets, reps, weight, note and the goes-up flag', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    const res = await alice.patch(`/api/workouts/exercises/${id}`).send({
      sets: 3,
      range: { min: 8, max: 10 },
      weight: 50,
      note: 'Below parallel',
      goesUpOnItsOwn: false,
    });
    expect(res.status).toBe(200);
    expect(res.body.plan.exercises[0]).toMatchObject({
      sets: 3,
      range: { min: 8, max: 10 },
      weight: 50,
      note: 'Below parallel',
      goesUpOnItsOwn: false,
    });
  });

  it('saves muscles on an exercise, reads them back and resets them with null', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    expect(created.body.plan.exercises[0].muscles).toBeNull();
    const id = created.body.plan.exercises[0].id;
    const muscles = { main: ['quads', 'glutes'], helps: ['adductors'] };
    const saved = await alice.patch(`/api/workouts/exercises/${id}`).send({ muscles });
    expect(saved.status).toBe(200);
    expect(saved.body.plan.exercises[0].muscles).toEqual(muscles);
    const reset = await alice.patch(`/api/workouts/exercises/${id}`).send({ muscles: null });
    expect(reset.body.plan.exercises[0].muscles).toBeNull();
  });

  it('keeps the saved muscles when an edit leaves them out', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    const muscles = { main: ['quads'], helps: ['glutes'] };
    await alice.patch(`/api/workouts/exercises/${id}`).send({ muscles });
    const res = await alice.patch(`/api/workouts/exercises/${id}`).send({ sets: 3 });
    expect(res.body.plan.exercises[0]).toMatchObject({ sets: 3, muscles });
  });

  it('refuses muscles that are unknown or in both lists, and keeps the saved ones', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    const muscles = { main: ['quads'], helps: [] };
    await alice.patch(`/api/workouts/exercises/${id}`).send({ muscles });
    const unknown = await alice
      .patch(`/api/workouts/exercises/${id}`)
      .send({ muscles: { main: ['pecs'], helps: [] } });
    const both = await alice
      .patch(`/api/workouts/exercises/${id}`)
      .send({ muscles: { main: ['quads'], helps: ['quads'] } });
    expect([unknown.status, both.status]).toEqual([400, 400]);
    const plan = await alice.get('/api/workouts/plan');
    expect(plan.body.plan.exercises[0].muscles).toEqual(muscles);
  });

  // Muscle parts request: part ids go into the same columns and come back as saved.
  it('saves muscle parts and refuses a part beside its own muscle', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    const muscles = { main: ['chest-middle', 'chest-lower'], helps: ['chest-upper', 'triceps'] };
    const saved = await alice.patch(`/api/workouts/exercises/${id}`).send({ muscles });
    expect(saved.status).toBe(200);
    expect(saved.body.plan.exercises[0].muscles).toEqual(muscles);
    const beside = await alice
      .patch(`/api/workouts/exercises/${id}`)
      .send({ muscles: { main: ['chest'], helps: ['chest-upper'] } });
    expect(beside.status).toBe(400);
    const plan = await alice.get('/api/workouts/plan');
    expect(plan.body.plan.exercises[0].muscles).toEqual(muscles);
  });

  it('refuses to turn on one side at a time without right-side sets', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    const res = await alice.patch(`/api/workouts/exercises/${id}`).send({ oneSideAtATime: true });
    expect(res.status).toBe(400);
  });

  it('does not let another user edit an exercise', async () => {
    const created = await alice.post('/api/workouts/exercises').send(squat);
    const id = created.body.plan.exercises[0].id;
    expect((await bob.patch(`/api/workouts/exercises/${id}`).send({ sets: 1 })).status).toBe(404);
  });

  it('adds, renames, orders and removes routines', async () => {
    await alice.post('/api/workouts/routines').send({ name: 'Workout A' });
    const second = await alice.post('/api/workouts/routines').send({ name: 'Workout B' });
    const [a, b] = second.body.plan.routines;
    expect([a.name, b.name]).toEqual(['Workout A', 'Workout B']);

    const reordered = await alice.put('/api/workouts/routines/order').send({ ids: [b.id, a.id] });
    expect(reordered.body.plan.routines.map((r: { name: string }) => r.name)).toEqual([
      'Workout B',
      'Workout A',
    ]);

    const renamed = await alice.patch(`/api/workouts/routines/${a.id}`).send({ name: 'Back' });
    expect(renamed.body.plan.routines[1].name).toBe('Back');

    const removed = await alice.delete(`/api/workouts/routines/${b.id}`);
    expect(removed.body.plan.routines.map((r: { name: string }) => r.name)).toEqual(['Back']);
  });

  it('refuses an order that leaves out a routine', async () => {
    const first = await alice.post('/api/workouts/routines').send({ name: 'A' });
    await alice.post('/api/workouts/routines').send({ name: 'B' });
    const res = await alice
      .put('/api/workouts/routines/order')
      .send({ ids: [first.body.plan.routines[0].id] });
    expect(res.status).toBe(400);
  });

  it('builds slots that each hold one exercise, orders and removes them', async () => {
    const routine = await alice.post('/api/workouts/routines').send({ name: 'A' });
    const routineId = routine.body.plan.routines[0].id;
    await alice.post('/api/workouts/exercises').send(squat);
    await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Lunge' });
    const library = (await alice.get('/api/workouts/plan')).body.plan.exercises;
    const [lunge, sq] = library; // alphabetical

    await alice.post(`/api/workouts/routines/${routineId}/slots`).send({ exerciseId: sq.id });
    const res = await alice
      .post(`/api/workouts/routines/${routineId}/slots`)
      .send({ exerciseId: lunge.id });
    expect(res.status).toBe(201);
    const [first, second] = res.body.plan.routines[0].slots;
    expect(first).toEqual({ id: first.id, exerciseId: sq.id });
    expect(second).toEqual({ id: second.id, exerciseId: lunge.id });

    const swapped = await alice
      .put(`/api/workouts/routines/${routineId}/slots/order`)
      .send({ ids: [second.id, first.id] });
    expect(swapped.body.plan.routines[0].slots.map((s: { id: number }) => s.id)).toEqual([
      second.id,
      first.id,
    ]);

    const removed = await alice.delete(`/api/workouts/routines/${routineId}/slots/${second.id}`);
    expect(removed.body.plan.routines[0].slots).toEqual([{ id: first.id, exerciseId: sq.id }]);
  });

  // A slot holds one exercise (CONTEXT.md, Slot): another lift on the day is a swap during the
  // workout, so a slot that names several exercises to take turns among is refused.
  it('refuses a slot that names several exercises', async () => {
    const routine = await alice.post('/api/workouts/routines').send({ name: 'Pull' });
    const routineId = routine.body.plan.routines[0].id;
    await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Pull-up' });
    const both = await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Pulldown' });
    const ids = both.body.plan.exercises.map((e: { id: number }) => e.id);

    const res = await alice
      .post(`/api/workouts/routines/${routineId}/slots`)
      .send({ exerciseIds: ids });
    expect(res.status).toBe(400);
    expect((await alice.get('/api/workouts/plan')).body.plan.routines[0].slots).toEqual([]);
  });

  it('refuses a slot that names another user’s exercise', async () => {
    const routine = await alice.post('/api/workouts/routines').send({ name: 'A' });
    const bobs = await bob.post('/api/workouts/exercises').send(squat);
    const res = await alice
      .post(`/api/workouts/routines/${routine.body.plan.routines[0].id}/slots`)
      .send({ exerciseId: bobs.body.plan.exercises[0].id });
    expect(res.status).toBe(400);
  });

  // The plan page's Replace: the slot keeps its place, takes another exercise, and the replaced
  // one stays in the library.
  it('changes the exercise a slot holds, in place', async () => {
    const routine = await alice.post('/api/workouts/routines').send({ name: 'Back' });
    const routineId = routine.body.plan.routines[0].id;
    await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Pull-up' });
    await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Lat pulldown' });
    await alice.post('/api/workouts/exercises').send({ ...squat, name: 'Row' });
    const library = (await alice.get('/api/workouts/plan')).body.plan.exercises;
    const id = (name: string) => library.find((e: { name: string }) => e.name === name).id;
    await alice
      .post(`/api/workouts/routines/${routineId}/slots`)
      .send({ exerciseId: id('Pull-up') });
    await alice.post(`/api/workouts/routines/${routineId}/slots`).send({ exerciseId: id('Row') });
    const [first, second] = (await alice.get('/api/workouts/plan')).body.plan.routines[0].slots;

    const res = await alice
      .patch(`/api/workouts/routines/${routineId}/slots/${first.id}`)
      .send({ exerciseId: id('Lat pulldown') });
    expect(res.status).toBe(200);
    expect(res.body.plan.routines[0].slots).toEqual([
      { id: first.id, exerciseId: id('Lat pulldown') },
      { id: second.id, exerciseId: id('Row') },
    ]);
    expect(res.body.plan.exercises).toHaveLength(3);
  });

  it('refuses to change a slot to another user’s exercise or in another user’s routine', async () => {
    const routine = await alice.post('/api/workouts/routines').send({ name: 'A' });
    const routineId = routine.body.plan.routines[0].id;
    const mine = await alice.post('/api/workouts/exercises').send(squat);
    const bobs = await bob.post('/api/workouts/exercises').send({ ...squat, name: 'Bobs' });
    await alice
      .post(`/api/workouts/routines/${routineId}/slots`)
      .send({ exerciseId: mine.body.plan.exercises[0].id });
    const slot = (await alice.get('/api/workouts/plan')).body.plan.routines[0].slots[0];
    const url = `/api/workouts/routines/${routineId}/slots/${slot.id}`;

    expect(
      (await alice.patch(url).send({ exerciseId: bobs.body.plan.exercises[0].id })).status,
    ).toBe(400);
    expect((await alice.patch(url).send({ exerciseIds: [1, 2] })).status).toBe(400);
    expect((await bob.patch(url).send({ exerciseId: bobs.body.plan.exercises[0].id })).status).toBe(
      404,
    );
    expect((await alice.get('/api/workouts/plan')).body.plan.routines[0].slots[0]).toEqual(slot);
  });

  it('loads the StrongLifts plan file, reusing a lift named in two routines', async () => {
    const res = await alice.post('/api/workouts/plan/import').send(strongliftsPlan);
    expect(res.status).toBe(201);
    const { exercises, routines } = res.body.plan;
    expect(exercises.map((e: { name: string }) => e.name)).toEqual([
      'Barbell row',
      'Bench press',
      'Deadlift',
      'Overhead press',
      'Squat',
    ]);
    expect(routines.map((r: { name: string }) => r.name)).toEqual(['Workout A', 'Workout B']);
    const squatId = exercises.find((e: { name: string }) => e.name === 'Squat').id;
    expect(routines[0].slots[0].exerciseId).toBe(squatId);
    expect(routines[1].slots[0].exerciseId).toBe(squatId);
  });

  it('loads nothing when the file has a bad slot', async () => {
    const res = await alice.post('/api/workouts/plan/import').send({
      routines: [
        { name: 'Good', slots: [{ exercise: { name: 'Row', kind: 'reps', sets: 3, reps: '8' } }] },
        { name: 'Bad', slots: [{ exercise: { name: 'Curl', kind: 'reps', sets: 3 } }] },
      ],
    });
    expect(res.status).toBe(400);
    expect((await alice.get('/api/workouts/plan')).body.plan.routines).toEqual([]);
  });

  it('will not load a plan file over a plan that has routines', async () => {
    await alice.post('/api/workouts/routines').send({ name: 'Mine' });
    expect((await alice.post('/api/workouts/plan/import').send(strongliftsPlan)).status).toBe(409);
  });

  it('loads the starter plan into an empty plan', async () => {
    const res = await alice.post('/api/workouts/plan/starter');
    expect(res.status).toBe(201);
    expect(res.body.plan.routines.map((r: { name: string }) => r.name)).toEqual([
      'Back and chest',
      'Shoulders and triceps',
      'Legs',
    ]);
    expect(res.body.plan.exercises).toHaveLength(22);
  });

  it('will not load the starter plan over a plan that has routines', async () => {
    await alice.post('/api/workouts/routines').send({ name: 'Mine' });
    expect((await alice.post('/api/workouts/plan/starter')).status).toBe(409);
  });

  it('keeps each user’s plan to themselves', async () => {
    await alice.post('/api/workouts/plan/import').send(strongliftsPlan);
    expect((await bob.get('/api/workouts/plan')).body.plan.routines).toEqual([]);
  });

  it('lets a user who holds an imported plan be deleted', async () => {
    const carolUser = await createUser('carol', 'carol@example.com', 'secret123');
    const carol = request.agent(createApp());
    await carol.post('/api/auth/login').send({ username: 'carol', password: 'secret123' });
    await carol.post('/api/workouts/plan/import').send(strongliftsPlan);

    await db.execute(sql`DELETE FROM users WHERE id = ${carolUser.id}`);

    const left = await db.execute(sql`SELECT count(*)::int AS n FROM routine_slots`);
    expect(left.rows[0]).toEqual({ n: 0 });
  });
});
