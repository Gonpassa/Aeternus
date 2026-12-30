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

// Writes every Source and note in one transaction, so a failure leaves nothing behind. Sources
// go in last-to-first because every ordering falls back to the id: the catalog lists the newest
// id first (listSourcesByUser) and a Source's notes read oldest id first (listNotesBySource), so
// the first Source in the file lists first on Read and its notes keep file order. One
// transaction shares one now(), which leaves the id as the only tiebreak.
export const insertPreparedSources = async (
  client: Pick<PoolClient, 'query'>,
  userId: number,
  sources: readonly PreparedSource[],
): Promise<{ sources: number; notes: number }> => {
  let noteCount = 0;
  await client.query('BEGIN');
  try {
    for (const source of [...sources].reverse()) {
      const created = await client.query<{ id: number }>(
        `INSERT INTO sources (user_id, title, kind, author, url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [userId, source.title, source.kind, source.author, source.url],
      );
      const sourceId = created.rows[0]?.id;
      if (sourceId === undefined) throw new Error('Insert did not return a row');
      for (const note of source.notes) {
        await client.query(
          `INSERT INTO notes (user_id, kind, source_id, body, excerpt, section, position,
                              open_question)
           VALUES ($1, 'literature', $2, $3, $4, $5, $6, $7)`,
          [
            userId,
            sourceId,
            note.body,
            note.excerpt,
            note.section,
            note.position,
            note.openQuestion,
          ],
        );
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
