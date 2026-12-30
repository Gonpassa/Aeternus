import request from 'supertest';
import { sql } from 'drizzle-orm';
import { runMigrations } from '../../db/migrate';
import { db, pool } from '../../db';
import { createUser } from '../../db/users';
import { createApp } from '../../app';
import { insertPreparedSources, listSourceTitles } from '../../db/notesImport';
import { prepareNotesFile } from './notesFile';

// Source: the notes-import plan - "inserts in one transaction so the first Source lists first
// on Read", and a file that fails part-way leaves nothing behind.
describe('notes file import (integration)', () => {
  let userId: number;
  let agent: ReturnType<typeof request.agent>;

  const notesFile = {
    sources: [
      {
        title: 'First reading',
        kind: 'book',
        notes: [
          { body: 'Primitive man, like us, is adapted to his environment.', section: 'One' },
          { body: 'Easily verifiable, and confirmed through experiments.', section: 'Two' },
        ],
      },
      {
        title: 'Second reading',
        kind: 'book',
        notes: [{ body: 'Primitive man, like us, is adapted to his environment.', section: 'One' }],
      },
      { title: 'Third reading, no notes', kind: 'book' },
    ],
  };

  beforeAll(async () => {
    await runMigrations();
    await db.execute(sql`TRUNCATE TABLE notes, sources, users RESTART IDENTITY CASCADE`);
    userId = (await createUser('alice', 'alice@example.com', 'secret123')).id;
    agent = request.agent(createApp());
    await agent.post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE TABLE notes, sources RESTART IDENTITY CASCADE`);
  });

  afterAll(async () => {
    await pool.end();
  });

  const load = async (file: unknown) => {
    const client = await pool.connect();
    try {
      return await insertPreparedSources(
        client,
        userId,
        prepareNotesFile(file, await listSourceTitles(client, userId)),
      );
    } finally {
      client.release();
    }
  };

  it('lists the first Source first on Read, the Source with no notes last', async () => {
    expect(await load(notesFile)).toEqual({ sources: 3, notes: 3 });

    const res = await agent.get('/api/sources');
    expect(res.body.sources.map((s: { title: string }) => s.title)).toEqual([
      'First reading',
      'Second reading',
      'Third reading, no notes',
    ]);
    expect(res.body.sources.map((s: { noteCount: number }) => s.noteCount)).toEqual([2, 1, 0]);
  });

  it('reads a Source notes in file order with their Locators', async () => {
    await load(notesFile);
    const list = await agent.get('/api/sources');
    const res = await agent.get(`/api/sources/${list.body.sources[0].id}`);

    expect(
      res.body.notes.map((n: { body: string; section: string }) => [n.section, n.body]),
    ).toEqual([
      ['One', 'Primitive man, like us, is adapted to his environment.'],
      ['Two', 'Easily verifiable, and confirmed through experiments.'],
    ]);
  });

  it('writes nothing when the file names a title already in Read', async () => {
    await load({ sources: [{ title: 'first READING', kind: 'book' }] });

    await expect(load(notesFile)).rejects.toThrow(/"First reading" is already among/);
    const res = await agent.get('/api/sources');
    expect(res.body.sources).toHaveLength(1);
  });

  it('rolls the whole load back when a row fails part-way', async () => {
    const prepared = prepareNotesFile(notesFile, []);
    const second = prepared[1];
    if (!second?.notes[0]) throw new Error('fixture');
    // A section with a NUL byte passes validation but Postgres refuses to store it.
    second.notes[0].section = 'bad\u0000section';

    const client = await pool.connect();
    try {
      await expect(insertPreparedSources(client, userId, prepared)).rejects.toThrow();
    } finally {
      client.release();
    }
    const res = await agent.get('/api/sources');
    expect(res.body.sources).toEqual([]);
  });
});
