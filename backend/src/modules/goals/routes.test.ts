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
    trackers: [
      {
        name: 'Longest run',
        fields: [
          {
            name: 'Distance',
            kind: 'number',
            unit: 'km',
            progress: { kind: 'latest', start: 0, target: 42 },
          },
        ],
      },
    ],
    milestones: [
      { title: 'Run a 10k' },
      { title: 'Run a half marathon', targetDate: '2027-04-25' },
    ],
  };

  const numberField = ({
    name = 'n',
    start = 0,
    target = 5,
  }: {
    name?: string;
    start?: number;
    target?: number;
  }) => ({ name, kind: 'number', unit: 'u', progress: { kind: 'total', start, target } });

  // A hip assessment: internal and external rotation, each a left and right pair, with the
  // internal one driving progress.
  const hips = {
    title: 'Restore my hip mobility',
    trackers: [
      {
        name: 'Hip rotation',
        fields: [
          {
            name: 'Internal rotation',
            kind: 'pair',
            unit: '°',
            progress: { kind: 'latest', start: 15, target: 40 },
          },
          { name: 'External rotation', kind: 'pair', unit: '°' },
        ],
      },
    ],
  };

  const trackerOf = async (agent: ReturnType<typeof request.agent>, goalId: number) => {
    const goal = (await agent.get(`/api/goals/${goalId}`)).body.goal;
    return goal.trackers[0] as {
      id: number;
      fields: { id: number }[];
      readings: { id: number; localDate: string; values: unknown[] }[];
    };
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
    it('creates a goal with its tracker, quote and milestones in order', async () => {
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
          progress: expect.objectContaining({
            name: 'Distance',
            fieldKind: 'number',
            unit: 'km',
            kind: 'latest',
            start: 0,
            target: 42,
            current: 0,
          }),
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
        expect.objectContaining({ year: null, why: null, progress: null, trackers: [] }),
      );
    });

    it.each([
      ['a blank title', { title: '  ' }],
      ['a year that is not a whole year', { title: 'x', year: 20.5 }],
      ['an impossible target date', { title: 'x', targetDate: '2027-02-31' }],
      ['a quote that is not text', { title: 'x', quote: 7 }],
      [
        'a progress field with equal start and target',
        { title: 'x', trackers: [{ name: 't', fields: [numberField({ start: 5, target: 5 })] }] },
      ],
      [
        'a field of an unknown kind',
        { title: 'x', trackers: [{ name: 't', fields: [{ name: 'n', kind: 'pace' }] }] },
      ],
      [
        'a number field with no unit',
        { title: 'x', trackers: [{ name: 't', fields: [{ name: 'n', kind: 'number' }] }] },
      ],
      ['a tracker with no fields', { title: 'x', trackers: [{ name: 't', fields: [] }] }],
      [
        'two fields driving progress',
        {
          title: 'x',
          trackers: [{ name: 't', fields: [numberField({}), numberField({ name: 'm' })] }],
        },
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

    it('updates only the fields sent and adds a tracker on update', async () => {
      const id = await createGoal(aliceAgent);
      const renamed = await aliceAgent
        .patch(`/api/goals/${id}`)
        .send({ title: 'Run the marathon' });
      expect(renamed.body.goal).toEqual(
        expect.objectContaining({ title: 'Run the marathon', why: marathon.why }),
      );
      const added = await aliceAgent.patch(`/api/goals/${id}`).send({
        trackers: [{ name: 'Weekly km', fields: [{ name: 'Km', kind: 'number', unit: 'km' }] }],
      });
      expect(added.body.goal.trackers.map((t: { name: string }) => t.name)).toEqual([
        'Longest run',
        'Weekly km',
      ]);
    });

    it('refuses a second field driving progress added by update', async () => {
      const id = await createGoal(aliceAgent);
      const res = await aliceAgent
        .patch(`/api/goals/${id}`)
        .send({ trackers: [{ name: 'More', fields: [numberField({})] }] });
      expect(res.status).toBe(400);
      expect((await aliceAgent.get(`/api/goals/${id}`)).body.goal.trackers).toHaveLength(1);
    });

    it('answers 404, not 400, to another user adding a progress field to a goal', async () => {
      const id = await createGoal(aliceAgent);
      const res = await bobAgent
        .patch(`/api/goals/${id}`)
        .send({ trackers: [{ name: 'More', fields: [numberField({})] }] });
      expect(res.status).toBe(404);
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
    it('appends a check-in and saves its number as a reading on the check-in date', async () => {
      const id = await createGoal(aliceAgent);
      const res = await aliceAgent.post(`/api/goals/${id}/check-ins`).send({
        localDate: '2027-03-14',
        note: '16 km along the river',
        reading: { value: 16 },
        direction: 'closer',
      });
      expect(res.status).toBe(201);
      expect(res.body.checkIn).toEqual(
        expect.objectContaining({ goalId: id, localDate: '2027-03-14', direction: 'closer' }),
      );
      expect(res.body.checkIn).not.toHaveProperty('value');
      const detail = (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect(detail.progress.current).toBe(16);
      expect(detail.checkIns).toHaveLength(1);
      expect(detail.trackers[0].readings).toEqual([
        expect.objectContaining({
          localDate: '2027-03-14',
          values: [{ fieldId: detail.trackers[0].fields[0].id, value: 16, right: null }],
        }),
      ]);
    });

    it('reads the latest reading by its day, not the largest and not the last saved', async () => {
      const id = await createGoal(aliceAgent);
      await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', reading: { value: 12 } });
      await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-07', reading: { value: 20 } });
      const detail = (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect(detail.checkIns.map((c: { localDate: string }) => c.localDate)).toEqual([
        '2027-03-07',
        '2027-03-14',
      ]);
      expect(detail.progress.current).toBe(12);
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
      ['a number that is not a number', { localDate: '2027-03-14', reading: { value: 'a lot' } }],
    ])('returns 400 for %s', async (_name, body) => {
      const id = await createGoal(aliceAgent);
      expect((await aliceAgent.post(`/api/goals/${id}/check-ins`).send(body)).status).toBe(400);
    });

    it('refuses a number on a goal that has no progress field', async () => {
      const id = await createGoal(aliceAgent, { title: 'Learn Italian' });
      const res = await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', reading: { value: 3 } });
      expect(res.status).toBe(400);
    });

    it('saves a pair check-in as left and right of the one reading', async () => {
      const id = await createGoal(aliceAgent, hips);
      const res = await aliceAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', reading: { value: 22, right: 30 } });
      expect(res.status).toBe(201);
      expect((await trackerOf(aliceAgent, id)).readings[0]?.values).toEqual([
        expect.objectContaining({ value: 22, right: 30 }),
      ]);
    });

    it('returns 404 for another user goal', async () => {
      const id = await createGoal(aliceAgent);
      const res = await bobAgent
        .post(`/api/goals/${id}/check-ins`)
        .send({ localDate: '2027-03-14', note: 'x' });
      expect(res.status).toBe(404);
    });
  });

  describe('trackers and readings', () => {
    const readingBody = (
      tracker: { fields: { id: number }[] },
      localDate: string,
      ir: [number, number],
      er?: [number, number],
    ) => ({
      localDate,
      values: [
        { fieldId: tracker.fields[0]?.id, value: ir[0], right: ir[1] },
        ...(er ? [{ fieldId: tracker.fields[1]?.id, value: er[0], right: er[1] }] : []),
      ],
    });

    describe('PATCH /api/goals/:id/trackers/:trackerId', () => {
      const edit = (tracker: { id: number; fields: { id: number }[] }, over: object = {}) => ({
        name: 'Hip range',
        fields: [
          {
            id: tracker.fields[0]?.id,
            name: 'IR',
            unit: 'deg',
            progress: { kind: 'latest', start: 10, target: 50 },
          },
          { id: tracker.fields[1]?.id, name: 'ER', unit: 'deg' },
        ],
        ...over,
      });

      it('renames, changes units and moves the target while the readings stay', async () => {
        const id = await createGoal(aliceAgent, hips);
        const tracker = await trackerOf(aliceAgent, id);
        await aliceAgent
          .post(`/api/goals/${id}/trackers/${tracker.id}/readings`)
          .send(readingBody(tracker, '2027-03-14', [24, 30]));

        const res = await aliceAgent
          .patch(`/api/goals/${id}/trackers/${tracker.id}`)
          .send(edit(tracker));

        expect(res.status).toBe(200);
        const saved = res.body.goal.trackers[0];
        expect(saved.name).toBe('Hip range');
        expect(saved.fields.map((f: { name: string; unit: string }) => [f.name, f.unit])).toEqual([
          ['IR', 'deg'],
          ['ER', 'deg'],
        ]);
        expect(saved.fields[0].progress).toEqual({ kind: 'latest', start: 10, target: 50 });
        expect(saved.readings).toHaveLength(1);
        expect(res.body.goal.progress).toEqual(
          expect.objectContaining({ start: 10, target: 50, current: 24 }),
        );
      });

      it('keeps the field list and the progress field fixed', async () => {
        const id = await createGoal(aliceAgent, hips);
        const tracker = await trackerOf(aliceAgent, id);
        const url = `/api/goals/${id}/trackers/${tracker.id}`;
        const fields = edit(tracker).fields;
        const [first, second] = fields;
        expect((await aliceAgent.patch(url).send(edit(tracker, { fields: [first] }))).status).toBe(
          400,
        );
        expect(
          (
            await aliceAgent.patch(url).send(
              edit(tracker, {
                fields: [first, { ...second, progress: { kind: 'total', start: 0, target: 5 } }],
              }),
            )
          ).status,
        ).toBe(400);
        expect(
          (
            await aliceAgent
              .patch(url)
              .send(edit(tracker, { fields: [{ ...first, progress: undefined }, second] }))
          ).status,
        ).toBe(400);
        expect(
          (
            await aliceAgent.patch(url).send(
              edit(tracker, {
                fields: [{ ...first, progress: { kind: 'latest', start: 5, target: 5 } }, second],
              }),
            )
          ).status,
        ).toBe(400);
        expect(
          (
            await aliceAgent
              .patch(url)
              .send(edit(tracker, { fields: [{ ...first, id: 999999 }, second] }))
          ).status,
        ).toBe(400);
        expect(
          (
            await aliceAgent
              .patch(url)
              .send(edit(tracker, { fields: [first, { ...second, unit: ' ' }] }))
          ).status,
        ).toBe(400);
        expect((await trackerOf(aliceAgent, id)).fields).toHaveLength(2);
      });

      it('keeps a count without a unit and ignores a kind sent in an edit', async () => {
        const id = await createGoal(aliceAgent, {
          title: 'Read',
          trackers: [{ name: 'Books', fields: [{ name: 'Read', kind: 'count' }] }],
        });
        const tracker = await trackerOf(aliceAgent, id);
        const res = await aliceAgent.patch(`/api/goals/${id}/trackers/${tracker.id}`).send({
          name: 'Books',
          fields: [{ id: tracker.fields[0]?.id, name: 'Read', kind: 'number', unit: 'reps' }],
        });
        expect(res.status).toBe(200);
        expect(res.body.goal.trackers[0].fields[0]).toEqual(
          expect.objectContaining({ kind: 'count', unit: null }),
        );
      });

      it('answers 404 to another user', async () => {
        const id = await createGoal(aliceAgent, hips);
        const tracker = await trackerOf(aliceAgent, id);
        const res = await bobAgent
          .patch(`/api/goals/${id}/trackers/${tracker.id}`)
          .send(edit(tracker));
        expect(res.status).toBe(404);
      });
    });

    it('reads a pair driving progress as the side farther from the target', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const goalOf = async () => (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect((await goalOf()).progress).toEqual(
        expect.objectContaining({ fieldKind: 'pair', start: 15, target: 40, current: 15 }),
      );
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      await aliceAgent.post(url).send(readingBody(tracker, '2027-03-07', [24, 30]));
      expect((await goalOf()).progress.current).toBe(24);
      await aliceAgent.post(url).send(readingBody(tracker, '2027-03-14', [35, 28], [40, 41]));
      expect((await goalOf()).progress.current).toBe(28);
    });

    it('reads the higher side when the target is below the start', async () => {
      const id = await createGoal(aliceAgent, {
        title: 'Lower the side gap',
        trackers: [
          {
            name: 't',
            fields: [
              {
                name: 'Gap',
                kind: 'pair',
                unit: 'cm',
                progress: { kind: 'latest', start: 20, target: 5 },
              },
            ],
          },
        ],
      });
      const tracker = await trackerOf(aliceAgent, id);
      await aliceAgent.post(`/api/goals/${id}/trackers/${tracker.id}/readings`).send({
        localDate: '2027-03-07',
        values: [{ fieldId: tracker.fields[0]?.id, value: 8, right: 12 }],
      });
      expect((await aliceAgent.get(`/api/goals/${id}`)).body.goal.progress.current).toBe(12);
    });

    it('lists readings newest first and lets a reading skip a field', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      await aliceAgent.post(url).send(readingBody(tracker, '2027-03-07', [24, 30], [30, 33]));
      const only = await aliceAgent.post(url).send(readingBody(tracker, '2027-03-14', [26, 31]));
      expect(only.status).toBe(201);
      const readings = (await trackerOf(aliceAgent, id)).readings;
      expect(readings.map((r) => r.localDate)).toEqual(['2027-03-14', '2027-03-07']);
      expect(readings.map((r) => r.values.length)).toEqual([1, 2]);
    });

    it('deletes a mistaken reading and progress falls back to the one before', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      await aliceAgent.post(url).send(readingBody(tracker, '2027-03-07', [24, 30]));
      const mistaken = (
        await aliceAgent.post(url).send(readingBody(tracker, '2027-03-14', [90, 95]))
      ).body.reading;
      expect((await aliceAgent.get(`/api/goals/${id}`)).body.goal.progress.current).toBe(90);
      expect((await aliceAgent.delete(`${url}/${mistaken.id}`)).status).toBe(204);
      expect((await aliceAgent.get(`/api/goals/${id}`)).body.goal.progress.current).toBe(24);
      expect((await aliceAgent.delete(`${url}/${mistaken.id}`)).status).toBe(404);
    });

    it('has no way to edit a reading', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      const reading = (
        await aliceAgent.post(url).send(readingBody(tracker, '2027-03-07', [24, 30]))
      ).body.reading;
      expect((await aliceAgent.patch(`${url}/${reading.id}`).send({ values: [] })).status).toBe(
        404,
      );
      expect((await aliceAgent.put(`${url}/${reading.id}`).send({})).status).toBe(404);
    });

    it.each([
      ['no values', () => ({ localDate: '2027-03-07', values: [] })],
      [
        'a pair with one side',
        (t: { fields: { id: number }[] }) => ({
          localDate: '2027-03-07',
          values: [{ fieldId: t.fields[0]?.id, value: 20 }],
        }),
      ],
      [
        'a field of another tracker',
        () => ({ localDate: '2027-03-07', values: [{ fieldId: 99999, value: 1, right: 2 }] }),
      ],
      [
        'a missing date',
        (t: { fields: { id: number }[] }) => ({
          values: [{ fieldId: t.fields[0]?.id, value: 1, right: 2 }],
        }),
      ],
    ])('returns 400 for a reading with %s', async (_name, makeBody) => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const res = await aliceAgent
        .post(`/api/goals/${id}/trackers/${tracker.id}/readings`)
        .send(makeBody(tracker));
      expect(res.status).toBe(400);
      expect((await trackerOf(aliceAgent, id)).readings).toEqual([]);
    });

    it('refuses a fractional count and a negative duration', async () => {
      const id = await createGoal(aliceAgent, {
        title: 'Handstand',
        trackers: [
          {
            name: 'Holds',
            fields: [
              { name: 'Hold', kind: 'duration' },
              { name: 'Attempts', kind: 'count' },
            ],
          },
        ],
      });
      const tracker = await trackerOf(aliceAgent, id);
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      const [hold, attempts] = tracker.fields;
      expect(
        (
          await aliceAgent
            .post(url)
            .send({ localDate: '2027-03-07', values: [{ fieldId: attempts?.id, value: 2.5 }] })
        ).status,
      ).toBe(400);
      expect(
        (
          await aliceAgent
            .post(url)
            .send({ localDate: '2027-03-07', values: [{ fieldId: hold?.id, value: -5 }] })
        ).status,
      ).toBe(400);
      expect(
        (
          await aliceAgent.post(url).send({
            localDate: '2027-03-07',
            values: [
              { fieldId: hold?.id, value: 45 },
              { fieldId: attempts?.id, value: 3 },
            ],
          })
        ).status,
      ).toBe(201);
    });

    it('keeps trackers and readings to their owner', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      const url = `/api/goals/${id}/trackers/${tracker.id}/readings`;
      const reading = (
        await aliceAgent.post(url).send(readingBody(tracker, '2027-03-07', [24, 30]))
      ).body.reading;
      expect(
        (await bobAgent.post(url).send(readingBody(tracker, '2027-03-08', [1, 1]))).status,
      ).toBe(404);
      expect((await bobAgent.delete(`${url}/${reading.id}`)).status).toBe(404);
      expect((await bobAgent.delete(`/api/goals/${id}/trackers/${tracker.id}`)).status).toBe(404);
      expect((await trackerOf(aliceAgent, id)).readings).toHaveLength(1);
    });

    it('deletes a tracker with its readings and ends the goal progress field', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      await aliceAgent
        .post(`/api/goals/${id}/trackers/${tracker.id}/readings`)
        .send(readingBody(tracker, '2027-03-07', [24, 30]));
      expect((await aliceAgent.delete(`/api/goals/${id}/trackers/${tracker.id}`)).status).toBe(204);
      const goal = (await aliceAgent.get(`/api/goals/${id}`)).body.goal;
      expect(goal.trackers).toEqual([]);
      expect(goal.progress).toBeNull();
      const left = await db.execute(sql`select count(*)::int as n from goal_readings`);
      expect(left.rows[0]).toEqual({ n: 0 });
    });

    it('lists the progress field on the goals list and the home summary', async () => {
      const id = await createGoal(aliceAgent, hips);
      await aliceAgent.put('/api/goals/home').send({ goalIds: [id] });
      const list = (await aliceAgent.get('/api/goals')).body.goals[0];
      const summary = (await aliceAgent.get('/api/goals/summary')).body.homeGoals[0];
      expect(list.progress).toEqual(expect.objectContaining({ name: 'Internal rotation' }));
      expect(summary.progress).toEqual(expect.objectContaining({ current: 15 }));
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

    it('refuses a half-described progress field and a second one on a goal', async () => {
      const id = await createGoal(aliceAgent, hips);
      const tracker = await trackerOf(aliceAgent, id);
      await expect(
        db.execute(
          sql`update goal_tracker_fields set progress_start = null where id = ${tracker.fields[0]?.id}`,
        ),
      ).rejects.toMatchObject({
        cause: { constraint: 'goal_tracker_fields_progress_all_or_none' },
      });
      await expect(
        db.execute(sql`update goal_tracker_fields set drives_progress = true,
          progress_kind = 'latest', progress_start = 0, progress_target = 1
          where id = ${tracker.fields[1]?.id}`),
      ).rejects.toMatchObject({
        cause: { constraint: 'goal_tracker_fields_goal_id_progress_idx' },
      });
    });
  });
});
