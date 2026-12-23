import request from 'supertest';
import { sql } from 'drizzle-orm';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { createUser } from '../../db/users';
import { createApp } from '../../app';

describe('goals routes (integration)', () => {
  let aliceAgent: ReturnType<typeof request.agent>;
  let bobAgent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    await runMigrations();
    await db.execute(sql`TRUNCATE TABLE goals, users RESTART IDENTITY CASCADE`);
    await createUser('alice', 'alice@example.com', 'secret123');
    await createUser('bob', 'bob@example.com', 'secret123');

    aliceAgent = request.agent(createApp());
    await aliceAgent.post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
    bobAgent = request.agent(createApp());
    await bobAgent.post('/api/auth/login').send({ username: 'bob', password: 'secret123' });
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE TABLE goals RESTART IDENTITY CASCADE`);
  });

  afterAll(async () => {
    await pool.end();
  });

  const marathon = {
    title: 'Run a marathon',
    why: 'To prove I can train for months, not days.',
    year: 2027,
    targetDate: '2027-09-26',
    targetName: 'Race day',
    quote: 'Keep showing up.',
    measure: { name: 'Longest run', unit: 'km', kind: 'latest', start: 0, target: 42 },
    milestones: [
      { title: 'Run a 10k' },
      { title: 'Run a half marathon', targetDate: '2027-04-25' },
    ],
  };

  const createGoal = async (
    agent: ReturnType<typeof request.agent>,
    body: Record<string, unknown> = marathon,
  ): Promise<number> => {
    const res = await agent.post('/api/goals').send(body);
    expect(res.status).toBe(201);
    return res.body.goal.id as number;
  };

  it('requires authentication', async () => {
    expect((await request(createApp()).get('/api/goals')).status).toBe(401);
    expect((await request(createApp()).get('/api/goals/summary')).status).toBe(401);
  });

  describe('POST /api/goals', () => {
    it('creates a goal with its measure, quote and milestones in order', async () => {
      const res = await aliceAgent.post('/api/goals').send(marathon);
      expect(res.status).toBe(201);
      expect(res.body.goal).toEqual(
        expect.objectContaining({
          title: 'Run a marathon',
          year: 2027,
          targetDate: '2027-09-26',
          targetName: 'Race day',
          quote: 'Keep showing up.',
          status: 'active',
          homePosition: null,
          measure: { name: 'Longest run', unit: 'km', kind: 'latest', start: 0, target: 42 },
          currentValue: 0,
          checkIns: [],
        }),
      );
      expect(res.body.goal.milestones.map((m: { title: string }) => m.title)).toEqual([
        'Run a 10k',
        'Run a half marathon',
      ]);
    });

    it('treats a goal without a year as Someday and needs only a title', async () => {
      const res = await aliceAgent.post('/api/goals').send({ title: 'Learn to sail' });
      expect(res.status).toBe(201);
      expect(res.body.goal).toEqual(
        expect.objectContaining({ year: null, why: null, measure: null, currentValue: null }),
      );
    });

    it.each([
      ['a blank title', { title: '  ' }],
      ['a year that is not a whole year', { title: 'x', year: 20.5 }],
      ['an impossible target date', { title: 'x', targetDate: '2027-02-31' }],
      ['a quote that is not text', { title: 'x', quote: 7 }],
      [
        'a measure with equal start and target',
        { title: 'x', measure: { name: 'n', unit: 'u', kind: 'total', start: 5, target: 5 } },
      ],
      [
        'a measure with an unknown kind',
        { title: 'x', measure: { name: 'n', unit: 'u', kind: 'pace', start: 0, target: 5 } },
      ],
      ['a blank milestone', { title: 'x', milestones: [{ title: '' }] }],
    ])('returns 400 for %s and saves nothing', async (_name, body) => {
      const res = await aliceAgent.post('/api/goals').send(body);
      expect(res.status).toBe(400);
      expect((await aliceAgent.get('/api/goals')).body.goals).toEqual([]);
    });
  });

  describe('reading and editing', () => {
    it('lists only the caller own goals, each with its milestones', async () => {
      await createGoal(aliceAgent);
      await createGoal(bobAgent, { title: 'Bob goal' });
      const res = await aliceAgent.get('/api/goals');
      expect(res.body.goals).toHaveLength(1);
      expect(res.body.goals[0].milestones).toHaveLength(2);
    });

    it('returns 404 for another user goal and for a malformed id', async () => {
      const id = await createGoal(aliceAgent);
      expect((await bobAgent.get(`/api/goals/${id}`)).status).toBe(404);
      expect((await bobAgent.patch(`/api/goals/${id}`).send({ title: 'mine' })).status).toBe(404);
      expect((await bobAgent.delete(`/api/goals/${id}`)).status).toBe(404);
      expect((await aliceAgent.get('/api/goals/nonsense')).status).toBe(404);
    });

    it('updates only the fields sent and clears the measure as a whole', async () => {
      const id = await createGoal(aliceAgent);
      const renamed = await aliceAgent
        .patch(`/api/goals/${id}`)
        .send({ title: 'Run the marathon' });
      expect(renamed.body.goal).toEqual(
        expect.objectContaining({ title: 'Run the marathon', why: marathon.why }),
      );
      const cleared = await aliceAgent.patch(`/api/goals/${id}`).send({ measure: null });
      expect(cleared.body.goal.measure).toBeNull();
      expect(cleared.body.goal.currentValue).toBeNull();
    });

    it('deletes a goal with its milestones and check-ins', async () => {
      const id = await createGoal(aliceAgent);
      await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', note: 'ran' });
      expect((await aliceAgent.delete(`/api/goals/${id}`)).status).toBe(204);
      expect((await aliceAgent.get(`/api/goals/${id}`)).status).toBe(404);
      const left = await db.execute(sql`select count(*)::int as n from goal_check_ins`);
      expect(left.rows[0]).toEqual({ n: 0 });
    });
  });

  describe('milestones', () => {
    it('adds, ticks, unticks and removes a milestone', async () => {
      const id = await createGoal(aliceAgent);
      const added = await aliceAgent
        .post(`/api/goals/${id}/milestones`)
        .send({ title: 'Buy shoes' });
      expect(added.status).toBe(201);
      expect(added.body.milestone.position).toBe(2);
      const milestoneId = added.body.milestone.id;

      const ticked = await aliceAgent
        .patch(`/api/goals/${id}/milestones/${milestoneId}`)
        .send({ done: true });
      expect(ticked.body.milestone.doneAt).toEqual(expect.any(String));
      const persisted = await aliceAgent.get(`/api/goals/${id}`);
      expect(persisted.body.goal.milestones[2].doneAt).toEqual(expect.any(String));

      const unticked = await aliceAgent
        .patch(`/api/goals/${id}/milestones/${milestoneId}`)
        .send({ done: false });
      expect(unticked.body.milestone.doneAt).toBeNull();

      expect((await aliceAgent.delete(`/api/goals/${id}/milestones/${milestoneId}`)).status).toBe(
        204,
      );
      expect((await aliceAgent.get(`/api/goals/${id}`)).body.goal.milestones).toHaveLength(2);
    });

    it('keeps the first tick time when a ticked milestone is ticked again', async () => {
      const id = await createGoal(aliceAgent);
      const milestoneId = (await aliceAgent.get(`/api/goals/${id}`)).body.goal.milestones[0].id;
      const first = await aliceAgent
        .patch(`/api/goals/${id}/milestones/${milestoneId}`)
        .send({ done: true });
      const second = await aliceAgent
        .patch(`/api/goals/${id}/milestones/${milestoneId}`)
        .send({ done: true });
      expect(second.body.milestone.doneAt).toBe(first.body.milestone.doneAt);
    });

    it('returns 404 for another user milestone and for one under a different goal', async () => {
      const id = await createGoal(aliceAgent);
      const otherId = await createGoal(aliceAgent, { title: 'Other' });
      const milestoneId = (await aliceAgent.get(`/api/goals/${id}`)).body.goal.milestones[0].id;
      expect(
        (await bobAgent.patch(`/api/goals/${id}/milestones/${milestoneId}`).send({ done: true }))
          .status,
      ).toBe(404);
      expect(
        (
          await aliceAgent
            .patch(`/api/goals/${otherId}/milestones/${milestoneId}`)
            .send({ done: true })
        ).status,
      ).toBe(404);
      expect((await bobAgent.post(`/api/goals/${id}/milestones`).send({ title: 'x' })).status).toBe(
        404,
      );
    });
  });

  describe('POST /api/goals/:id/check-ins', () => {
    it('appends a check-in whose number becomes the goal current value', async () => {
      const id = await createGoal(aliceAgent);
      const res = await aliceAgent.post(`/api/goals/${id}/check-ins`).send({
        localDate: '2027-03-14',
        note: '16 km along the river',
        value: 16,
        direction: 'closer',
      });
      expect(res.status).toBe(201);
      expect(res.body.checkIn).toEqual(
        expect.objectContaining({
          goalId: id,
          localDate: '2027-03-14',
          value: 16,
          direction: 'closer',
        }),
      );
      const detail = (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect(detail.currentValue).toBe(16);
      expect(detail.checkIns).toHaveLength(1);
    });

    it('lists check-ins newest first and reads the latest number, not the largest', async () => {
      const id = await createGoal(aliceAgent);
      await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-07', value: 20 });
      await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', value: 12 });
      const detail = (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect(detail.checkIns.map((c: { localDate: string }) => c.localDate)).toEqual([
        '2027-03-14',
        '2027-03-07',
      ]);
      expect(detail.currentValue).toBe(12);
    });

    it('has no way to change or remove a check-in', async () => {
      const id = await createGoal(aliceAgent);
      const checkInId = (
        await aliceAgent
          .post(`/api/goals/${id}/check-ins`)
          .send({ localDate: '2027-03-14', note: 'ran' })
      ).body.checkIn.id;
      expect(
        (await aliceAgent.patch(`/api/goals/${id}/check-ins/${checkInId}`).send({ note: 'x' }))
          .status,
      ).toBe(404);
      expect((await aliceAgent.delete(`/api/goals/${id}/check-ins/${checkInId}`)).status).toBe(404);
      expect((await aliceAgent.put(`/api/goals/${id}/check-ins`).send({})).status).toBe(404);
    });

    it.each([
      ['an empty check-in', { localDate: '2027-03-14' }],
      ['a missing local date', { note: 'ran' }],
      ['an unknown direction', { localDate: '2027-03-14', direction: 'behind' }],
      ['a number that is not a number', { localDate: '2027-03-14', value: 'a lot' }],
    ])('returns 400 for %s', async (_name, body) => {
      const id = await createGoal(aliceAgent);
      expect((await aliceAgent.post(`/api/goals/${id}/check-ins`).send(body)).status).toBe(400);
    });

    it('refuses a number on a goal that has no measure', async () => {
      const id = await createGoal(aliceAgent, { title: 'Learn Italian' });
      const res = await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', value: 3 });
      expect(res.status).toBe(400);
    });

    it('returns 404 for another user goal', async () => {
      const id = await createGoal(aliceAgent);
      const res = await bobAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', note: 'x' });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/goals/:id/status', () => {
    it('records achieved with its note and takes the goal off home', async () => {
      const id = await createGoal(aliceAgent);
      await aliceAgent.put('/api/goals/home').send({ goalIds: [id] });
      const res = await aliceAgent
        .post(`/api/goals/${id}/status`)
        .send({ status: 'achieved', note: 'Finished in 4:12.' });
      expect(res.status).toBe(200);
      expect(res.body.goal).toEqual(
        expect.objectContaining({
          status: 'achieved',
          statusNote: 'Finished in 4:12.',
          statusAt: expect.any(String),
          homePosition: null,
        }),
      );
    });

    it('records let go, and refuses a missing note or an unknown status', async () => {
      const id = await createGoal(aliceAgent);
      expect(
        (await aliceAgent.post(`/api/goals/${id}/status`).send({ status: 'let_go' })).status,
      ).toBe(400);
      expect(
        (await aliceAgent.post(`/api/goals/${id}/status`).send({ status: 'failed', note: 'x' }))
          .status,
      ).toBe(400);
      const res = await aliceAgent
        .post(`/api/goals/${id}/status`)
        .send({ status: 'let_go', note: 'My knee said no.' });
      expect(res.body.goal.status).toBe('let_go');
    });

    it('refuses a second ending and a check-in after the first', async () => {
      const id = await createGoal(aliceAgent);
      await aliceAgent.post(`/api/goals/${id}/status`).send({ status: 'achieved', note: 'Done.' });
      expect(
        (await aliceAgent.post(`/api/goals/${id}/status`).send({ status: 'let_go', note: 'x' }))
          .status,
      ).toBe(409);
      expect(
        (
          await aliceAgent
            .post(`/api/goals/${id}/check-ins`)
            .send({ localDate: '2027-10-01', note: 'x' })
        ).status,
      ).toBe(409);
    });

    it('returns 404 for another user goal', async () => {
      const id = await createGoal(aliceAgent);
      expect(
        (await bobAgent.post(`/api/goals/${id}/status`).send({ status: 'let_go', note: 'x' }))
          .status,
      ).toBe(404);
    });
  });

  describe('PUT /api/goals/home', () => {
    it('pins up to three goals in the order sent and reorders them', async () => {
      const a = await createGoal(aliceAgent, { title: 'A' });
      const b = await createGoal(aliceAgent, { title: 'B' });
      const c = await createGoal(aliceAgent, { title: 'C' });
      const first = await aliceAgent.put('/api/goals/home').send({ goalIds: [a, b, c] });
      expect(first.body.goals.map((g: { title: string }) => g.title)).toEqual(['A', 'B', 'C']);
      const swapped = await aliceAgent.put('/api/goals/home').send({ goalIds: [c, a] });
      expect(
        swapped.body.goals.map((g: { title: string; homePosition: number }) => [
          g.title,
          g.homePosition,
        ]),
      ).toEqual([
        ['C', 1],
        ['A', 2],
      ]);
      const detail = (await aliceAgent.get(`/api/goals/${b}`)).body.goal;
      expect(detail.homePosition).toBeNull();
    });

    it('refuses a fourth goal, a repeat, an ended goal and another user goal', async () => {
      const ids = [];
      for (const title of ['A', 'B', 'C', 'D']) ids.push(await createGoal(aliceAgent, { title }));
      expect((await aliceAgent.put('/api/goals/home').send({ goalIds: ids })).status).toBe(400);
      expect(
        (await aliceAgent.put('/api/goals/home').send({ goalIds: [ids[0], ids[0]] })).status,
      ).toBe(400);
      await aliceAgent.post(`/api/goals/${ids[1]}/status`).send({ status: 'let_go', note: 'x' });
      expect((await aliceAgent.put('/api/goals/home').send({ goalIds: [ids[1]] })).status).toBe(
        400,
      );
      expect((await bobAgent.put('/api/goals/home').send({ goalIds: [ids[0]] })).status).toBe(400);
      expect((await aliceAgent.get('/api/goals/summary')).body.homeGoals).toEqual([]);
    });
  });

  describe('GET /api/goals/summary', () => {
    it('returns the home goals in order with their milestones', async () => {
      const a = await createGoal(aliceAgent, { title: 'A' });
      const b = await createGoal(aliceAgent, { title: 'B', milestones: [{ title: 'Step' }] });
      await aliceAgent.put('/api/goals/home').send({ goalIds: [b, a] });
      const res = await aliceAgent.get('/api/goals/summary?asOf=2027-03-14');
      expect(res.body.homeGoals.map((g: { title: string }) => g.title)).toEqual(['B', 'A']);
      expect(res.body.homeGoals[0].milestones).toHaveLength(1);
      expect(res.body.hasAnyGoals).toBe(true);
    });

    // 2027-03-14 is a Sunday; the week a check-in counts for starts that day.
    it('lists the goals open for check-in by id, oldest first', async () => {
      const first = await createGoal(aliceAgent, { title: 'First' });
      const checked = await createGoal(aliceAgent, { title: 'Checked' });
      const third = await createGoal(aliceAgent, { title: 'Third' });
      await aliceAgent
        .post(`/api/goals/${checked}/check-ins`)
        .send({ localDate: '2027-03-14', note: 'ok' });
      const res = await aliceAgent.get('/api/goals/summary?asOf=2027-03-14');
      expect(res.body.openCheckInGoalIds).toEqual([first, third]);
      expect(res.body.openCheckInCount).toBe(2);
    });

    it('counts active goals with no check-in since the most recent Sunday', async () => {
      const checked = await createGoal(aliceAgent, { title: 'Checked' });
      await createGoal(aliceAgent, { title: 'Open' });
      const ended = await createGoal(aliceAgent, { title: 'Ended' });
      await aliceAgent.post(`/api/goals/${ended}/status`).send({ status: 'let_go', note: 'x' });
      await aliceAgent
        .post(`/api/goals/${checked}/check-ins`)
        .send({ localDate: '2027-03-14', note: 'ok' });

      expect(
        (await aliceAgent.get('/api/goals/summary?asOf=2027-03-14')).body.openCheckInCount,
      ).toBe(1);
      // Wednesday of the same week: the Sunday check-in still counts.
      expect(
        (await aliceAgent.get('/api/goals/summary?asOf=2027-03-17')).body.openCheckInCount,
      ).toBe(1);
      // The next Sunday starts a fresh week, and both active goals are open again.
      expect(
        (await aliceAgent.get('/api/goals/summary?asOf=2027-03-21')).body.openCheckInCount,
      ).toBe(2);
    });

    it('is empty for a new user and does not count another user goals', async () => {
      await createGoal(bobAgent);
      const res = await aliceAgent.get('/api/goals/summary?asOf=2027-03-14');
      expect(res.body).toEqual({
        homeGoals: [],
        openCheckInCount: 0,
        openCheckInGoalIds: [],
        hasAnyGoals: false,
      });
    });

    it('returns 400 for an invalid asOf', async () => {
      expect((await aliceAgent.get('/api/goals/summary?asOf=tomorrow')).status).toBe(400);
    });
  });

  describe('table constraints', () => {
    it('refuses a closed goal with no note and a pinned goal that is not active', async () => {
      const id = await createGoal(aliceAgent);
      await expect(
        db.execute(sql`update goals set status = 'achieved' where id = ${id}`),
      ).rejects.toMatchObject({ cause: { constraint: 'goals_closed_has_note' } });
      await expect(
        db.execute(
          sql`update goals set status = 'let_go', status_note = 'n', status_at = now(), home_position = 1 where id = ${id}`,
        ),
      ).rejects.toMatchObject({ cause: { constraint: 'goals_home_position_range' } });
    });

    it('refuses a half-described measure', async () => {
      const id = await createGoal(aliceAgent, { title: 'x' });
      await expect(
        db.execute(sql`update goals set measure_name = 'km' where id = ${id}`),
      ).rejects.toMatchObject({ cause: { constraint: 'goals_measure_all_or_none' } });
    });
  });
});
