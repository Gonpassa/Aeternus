import type { Client, PoolClient } from 'pg';
import type { PreparedSource } from '../modules/notes/notesFile';

export const listSourceTitles = async (
  client: Pick<Client, 'query'>,
  userId: number,
): Promise<string[]> => {
  const { rows } = await client.query<{ title: string }>(
    'SELECT title FROM sources WHERE user_id = $1',
    [userId],
  );
  return rows.map((row) => row.title);
};

// Writes every Source and note in one transaction, so a failure leaves nothing behind. The
// catalog lists the Source with the newest note first and the reading page lists notes oldest
// first, so stamps run backwards across Sources and forwards inside each: the first Source in
// the file reads first on Read and each Source's notes read in file order. One transaction has
// one now(), hence the explicit millisecond offsets.
export const insertPreparedSources = async (
  client: Pick<PoolClient, 'query'>,
  userId: number,
  sources: readonly PreparedSource[],
): Promise<{ sources: number; notes: number }> => {
  let offsetMs = 0;
  let noteCount = 0;
  await client.query('BEGIN');
  try {
    for (const source of [...sources].reverse()) {
      const created = await client.query<{ id: number }>(
        `INSERT INTO sources (user_id, title, kind, author, url, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, now() + $6 * interval '1 millisecond',
                 now() + $6 * interval '1 millisecond')
         RETURNING id`,
        [userId, source.title, source.kind, source.author, source.url, offsetMs],
      );
      offsetMs += 1;
      const sourceId = created.rows[0]?.id;
      if (sourceId === undefined) throw new Error('Insert did not return a row');
      for (const note of source.notes) {
        await client.query(
          `INSERT INTO notes (user_id, kind, source_id, body, excerpt, section, position,
                              open_question, created_at, updated_at)
           VALUES ($1, 'literature', $2, $3, $4, $5, $6, $7, now() + $8 * interval '1 millisecond',
                   now() + $8 * interval '1 millisecond')`,
          [
            userId,
            sourceId,
            note.body,
            note.excerpt,
            note.section,
            note.position,
            note.openQuestion,
            offsetMs,
          ],
        );
        offsetMs += 1;
        noteCount += 1;
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
  return { sources: sources.length, notes: noteCount };
};
