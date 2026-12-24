import request from 'supertest';
import { sql } from 'drizzle-orm';
import { GOAL_FILE_MAX_BYTES } from '@nee3/shared-types';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { createUser } from '../../db/users';
import { createApp } from '../../app';

// Intent: AETE-32 plan, part goal-files-links - a goal holds links and files (photos, PDFs) in
// its own Postgres tables, served only to their owner, capped at 20 MB on the server.
describe('goal attachments (integration)', () => {
  let alice: ReturnType<typeof request.agent>;
  let bob: ReturnType<typeof request.agent>;
  let signedOut: ReturnType<typeof request.agent>;

  // Smallest real files the signature check accepts: a JPEG starts FF D8 FF, a PDF "%PDF-".
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2048, 7)]);
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(4096, 9)]);

  beforeAll(async () => {
    await runMigrations();
    await db.execute(sql`TRUNCATE TABLE goals, users RESTART IDENTITY CASCADE`);
    await createUser('alice', 'alice@example.com', 'secret123');
    await createUser('bob', 'bob@example.com', 'secret123');
    alice = request.agent(createApp());
    await alice.post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
    bob = request.agent(createApp());
    await bob.post('/api/auth/login').send({ username: 'bob', password: 'secret123' });
    signedOut = request.agent(createApp());
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE TABLE goals RESTART IDENTITY CASCADE`);
  });

  afterAll(async () => {
    await pool.end();
  });

  const rowCount = async (table: 'goal_attachments' | 'goal_attachment_bytes'): Promise<number> => {
    const res = await db.execute(sql`select count(*)::int as count from ${sql.identifier(table)}`);
    return (res.rows[0] as { count: number }).count;
  };

  const newGoal = async (): Promise<number> => {
    const res = await alice.post('/api/goals').send({ title: 'Restore my hip mobility' });
    return res.body.goal.id as number;
  };

  const upload = (
    agent: ReturnType<typeof request.agent>,
    goalId: number,
    file: Buffer,
    type: string,
    title = 'Hip assessment',
  ) =>
    agent
      .post(`/api/goals/${goalId}/files`)
      .field('title', title)
      .field('localDate', '2026-12-01')
      .attach('file', file, { filename: 'assessment.bin', contentType: type });

  it('adds a link with a date and lists it on the goal', async () => {
    const goalId = await newGoal();
    const res = await alice.post(`/api/goals/${goalId}/links`).send({
      title: 'Hip mobility guide',
      localDate: '2026-12-01',
      url: 'https://example.com/hips',
    });
    expect(res.status).toBe(201);
    expect(res.body.attachment).toMatchObject({
      kind: 'link',
      title: 'Hip mobility guide',
      localDate: '2026-12-01',
      url: 'https://example.com/hips',
      fileName: null,
      size: null,
    });
    const goal = await alice.get(`/api/goals/${goalId}`);
    expect(goal.body.goal.attachments.map((a: { title: string }) => a.title)).toEqual([
      'Hip mobility guide',
    ]);
  });

  it('refuses a link that is not a web address, or has no title', async () => {
    const goalId = await newGoal();
    for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'not a url', '']) {
      const res = await alice.post(`/api/goals/${goalId}/links`).send({ title: 'x', url });
      expect(res.status).toBe(400);
    }
    const untitled = await alice
      .post(`/api/goals/${goalId}/links`)
      .send({ title: '  ', url: 'https://example.com' });
    expect(untitled.status).toBe(400);
  });

  it('stores a photo and a PDF as bytes and serves them back with their type and nosniff', async () => {
    const goalId = await newGoal();
    const photo = await upload(alice, goalId, jpeg, 'image/jpeg');
    const doc = await upload(alice, goalId, pdf, 'application/pdf', 'Physio report');
    expect(photo.status).toBe(201);
    expect(photo.body.attachment).toMatchObject({
      kind: 'file',
      contentType: 'image/jpeg',
      size: jpeg.length,
      fileName: 'assessment.bin',
      url: null,
    });

    const photoBack = await alice
      .get(`/api/goals/${goalId}/files/${photo.body.attachment.id}`)
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => done(null, Buffer.concat(chunks)));
      });
    expect(photoBack.status).toBe(200);
    expect(photoBack.headers['content-type']).toBe('image/jpeg');
    expect(photoBack.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(photoBack.body as Buffer, jpeg)).toBe(0);

    const docBack = await alice.get(`/api/goals/${goalId}/files/${doc.body.attachment.id}`);
    expect(docBack.headers['content-type']).toBe('application/pdf');
  });

  it('keeps a Spanish file name whole and serves it with an encoded save-as name', async () => {
    const goalId = await newGoal();
    const res = await alice
      .post(`/api/goals/${goalId}/files`)
      .field('title', 'Evaluación de cadera')
      .attach('file', pdf, {
        filename: 'Evaluación de cadera.pdf',
        contentType: 'application/pdf',
      });
    expect(res.body.attachment.fileName).toBe('Evaluación de cadera.pdf');
    const back = await alice.get(`/api/goals/${goalId}/files/${res.body.attachment.id}`);
    expect(back.status).toBe(200);
    expect(back.headers['content-disposition']).toContain(
      "filename*=UTF-8''Evaluaci%C3%B3n%20de%20cadera.pdf",
    );
  });

  it('never puts bytes in the goal API', async () => {
    const goalId = await newGoal();
    await upload(alice, goalId, pdf, 'application/pdf');
    const goal = await alice.get(`/api/goals/${goalId}`);
    expect(Object.keys(goal.body.goal.attachments[0]).sort()).toEqual([
      'contentType',
      'createdAt',
      'fileName',
      'goalId',
      'id',
      'kind',
      'localDate',
      'size',
      'title',
      'url',
    ]);
  });

  it('refuses a file over 20 MB with 413 and keeps nothing', async () => {
    const goalId = await newGoal();
    const big = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(GOAL_FILE_MAX_BYTES, 1)]);
    const res = await upload(alice, goalId, big, 'application/pdf');
    expect(res.status).toBe(413);
    expect(await rowCount('goal_attachments')).toBe(0);
  });

  it('refuses a type that is not a photo or a PDF, bytes that do not match, and no file', async () => {
    const goalId = await newGoal();
    expect(
      (await upload(alice, goalId, Buffer.from('<script>1</script>'), 'text/html')).status,
    ).toBe(400);
    expect((await upload(alice, goalId, Buffer.from('plain text'), 'application/pdf')).status).toBe(
      400,
    );
    expect((await upload(alice, goalId, pdf, 'image/jpeg')).status).toBe(400);
    const none = await alice.post(`/api/goals/${goalId}/files`).field('title', 'x');
    expect(none.status).toBe(400);
  });

  it('serves and deletes only for the signed-in owner', async () => {
    const goalId = await newGoal();
    const file = (await upload(alice, goalId, pdf, 'application/pdf')).body.attachment.id;
    expect((await signedOut.get(`/api/goals/${goalId}/files/${file}`)).status).toBe(401);
    expect((await bob.get(`/api/goals/${goalId}/files/${file}`)).status).toBe(404);
    expect((await bob.delete(`/api/goals/${goalId}/attachments/${file}`)).status).toBe(404);
    expect((await upload(bob, goalId, pdf, 'application/pdf')).status).toBe(404);
    expect((await alice.get(`/api/goals/${goalId}/files/${file}`)).status).toBe(200);
  });

  it('will not download a link as a file', async () => {
    const goalId = await newGoal();
    const link = (
      await alice
        .post(`/api/goals/${goalId}/links`)
        .send({ title: 'x', url: 'https://example.com' })
    ).body.attachment.id;
    expect((await alice.get(`/api/goals/${goalId}/files/${link}`)).status).toBe(404);
  });

  it('deletes an attachment with its bytes, and a goal takes its attachments with it', async () => {
    const goalId = await newGoal();
    const first = (await upload(alice, goalId, pdf, 'application/pdf')).body.attachment.id;
    await upload(alice, goalId, jpeg, 'image/jpeg');
    expect((await alice.delete(`/api/goals/${goalId}/attachments/${first}`)).status).toBe(204);
    expect((await alice.get(`/api/goals/${goalId}/files/${first}`)).status).toBe(404);
    expect(await rowCount('goal_attachment_bytes')).toBe(1);
    await alice.delete(`/api/goals/${goalId}`);
    expect(await rowCount('goal_attachment_bytes')).toBe(0);
  });
});
