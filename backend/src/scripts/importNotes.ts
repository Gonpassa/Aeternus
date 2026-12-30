import dotenv from 'dotenv';
import { readFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { Client } from 'pg';
import { insertPreparedSources, listSourceTitles } from '../db/notesImport';
import { prepareNotesFile } from '../modules/notes/notesFile';
import { assertLoopbackUrl } from './journalChat/pull';
import { withTunnel } from './journalChat/tunnel';

const loadFile = async (file: string, url: string): Promise<void> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(file, 'utf-8'));
  } catch {
    // The parser's own message can quote the text around the fault.
    throw new Error('The file could not be read as JSON.');
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const username = process.env.JOURNAL_USERNAME;
    const users = await client.query<{ id: number }>(
      username ? 'SELECT id FROM users WHERE username = $1' : 'SELECT id FROM users',
      username ? [username] : [],
    );
    const user = users.rows[0];
    if (!user || users.rows.length > 1) {
      throw new Error(
        `Expected exactly one user, found ${users.rows.length}. Set JOURNAL_USERNAME to choose.`,
      );
    }
    const prepared = prepareNotesFile(parsed, await listSourceTitles(client, user.id));
    const counts = await insertPreparedSources(client, user.id, prepared);
    // Counts only: this output must stay free of note content.
    // eslint-disable-next-line no-console
    console.log(`Loaded ${counts.sources} Sources and ${counts.notes} Literature notes.`);
  } finally {
    await client.end();
  }
};

const run = async (): Promise<void> => {
  const file = process.argv[2];
  if (!file) throw new Error('Usage: npm run notes:import -- <notes file>.json');

  // Same settings file and variables as journal:pull; variables already set in the shell win.
  dotenv.config({ path: path.join(os.homedir(), '.aeternus', 'env') });
  const url = process.env.JOURNAL_SOURCE_URL;
  if (!url) throw new Error('Set JOURNAL_SOURCE_URL. See docs/journal-chat.md.');
  assertLoopbackUrl(url);

  const flyApp = process.env.JOURNAL_FLY_APP;
  if (flyApp) {
    await withTunnel(flyApp, Number(new URL(url).port || 5432), () => loadFile(file, url));
  } else {
    await loadFile(file, url);
  }
};

if (require.main === module) {
  run().catch((err: Error) => {
    // eslint-disable-next-line no-console
    console.error(err.message);
    process.exit(1);
  });
}
