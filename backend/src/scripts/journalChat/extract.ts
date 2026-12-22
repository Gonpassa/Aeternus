import { mkdir, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import readline from 'readline';
import {
  agreement,
  entryPrompt,
  EXTRACTION_SCHEMA,
  Extraction,
  Field,
  FIELDS,
  moodIsConsistent,
  parseExtraction,
  pickSample,
  systemPrompt,
  Verdicts,
} from './extraction';
import { assertLocalModel, JsonReply, ollamaJson } from './ollama';
import { readSnapshot } from './snapshot';

const DEFAULT_MODEL = 'qwen3.6:27b';
const DEFAULT_COUNT = 25;
const DIM = (s: string): string => `\x1b[2m${s}\x1b[0m`;

const log = (line = ''): void => {
  // eslint-disable-next-line no-console
  console.log(line);
};

interface Timed {
  extraction: Extraction;
  reply: JsonReply;
}

const describe = (field: Field, e: Extraction): string[] => {
  switch (field) {
    case 'mood':
      return [
        `${e.mood.primary} / ${e.mood.specific}${moodIsConsistent(e) ? '' : "  (specific emotion is not in that mood's list)"}`,
      ];
    case 'themes':
      return [e.themes.join(', ') || '(none)'];
    case 'people':
      return e.people.length ? e.people.map((p) => `${p.name} - ${p.relation}`) : ['(none)'];
    default:
      return e.events.length ? e.events.map((ev) => `${ev.what} [${ev.when}]`) : ['(none)'];
  }
};

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)}s`;

const main = async (): Promise<void> => {
  const model = process.env.JOURNAL_CHAT_MODEL ?? DEFAULT_MODEL;
  const count = Number(process.env.JOURNAL_EXTRACT_COUNT ?? DEFAULT_COUNT);
  await assertLocalModel(model);
  const snapshot = await readSnapshot();
  const sample = pickSample(snapshot.entries, count);
  const extract = ollamaJson(model);

  log(`${model} on this machine, ${sample.length} of ${snapshot.entries.length} entries.`);
  log(
    'For each field press y (right), n (wrong) or s (skip). Ctrl-C stops and prints what you marked.\n',
  );

  // Extraction runs one entry ahead of the review, so the model works while you read.
  // Each starts after the last finishes, so the timings are not shared between entries.
  let chain: Promise<unknown> = Promise.resolve();
  const jobs: Promise<Timed>[] = sample.map((entry) => {
    const job = chain.then(async () => {
      const reply = await extract(systemPrompt(), entryPrompt(entry), EXTRACTION_SCHEMA);
      return { extraction: parseExtraction(reply.content), reply };
    });
    chain = job.catch(() => undefined);
    return job;
  });
  jobs.forEach((job) => job.catch(() => undefined));

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const verdicts: Verdicts[] = [];
  const marked: { date: string; verdicts: Verdicts }[] = [];
  const replies: JsonReply[] = [];
  let stopped = false;
  // Reading lines through one iterator keeps answers that arrive before the question is asked.
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question: string): Promise<string> => {
    process.stdout.write(question);
    const next = await lines.next();
    if (next.done) stopped = true;
    return next.done ? 's' : next.value;
  };

  for (let i = 0; i < sample.length && !stopped; i += 1) {
    const entry = sample[i]!;
    log(`${'-'.repeat(60)}\n[${i + 1}/${sample.length}] ${entry.date}  ${entry.title}\n`);
    log(entry.text);
    log();
    // eslint-disable-next-line no-await-in-loop
    const timed = await jobs[i]!.catch((err: Error) => {
      log(`Extraction failed: ${err.message}`);
      return undefined;
    });
    if (timed) {
      replies.push(timed.reply);
      log(
        DIM(
          `extracted in ${seconds(timed.reply.loadMs + timed.reply.promptMs + timed.reply.outputMs)}`,
        ),
      );
      const mine: Verdicts = {};
      for (const field of FIELDS) {
        if (stopped) break;
        log(`\n${field}:`);
        describe(field, timed.extraction).forEach((line) => log(`  ${line}`));
        // eslint-disable-next-line no-await-in-loop
        const answer = await ask(`${field} right? [y/n/s] `);
        const key = answer.trim().toLowerCase();
        if (key === 'y' || key === 'n') mine[field] = key === 'y';
      }
      verdicts.push(mine);
      marked.push({ date: entry.date, verdicts: mine });
    }
    log();
  }
  rl.close();

  log(`${'='.repeat(60)}\nAgreement on ${verdicts.length} entries marked`);
  const totals = agreement(verdicts);
  for (const field of FIELDS) {
    const { right, marked: n } = totals[field];
    log(
      `  ${field.padEnd(7)} ${n ? `${right}/${n}  ${Math.round((100 * right) / n)}%` : 'no marks'}`,
    );
  }

  if (replies.length) {
    const sum = (pick: (r: JsonReply) => number): number =>
      replies.reduce((a, r) => a + pick(r), 0);
    const perEntry = replies.map((r) => r.promptMs + r.outputMs);
    const mean = sum((r) => r.promptMs + r.outputMs) / replies.length;
    log(
      `\nTiming over ${replies.length} extractions (model load ${seconds(Math.max(...replies.map((r) => r.loadMs)))} once, not counted below)`,
    );
    log(`  per entry  mean ${seconds(mean)}  slowest ${seconds(Math.max(...perEntry))}`);
    log(
      `  reading    ${Math.round((sum((r) => r.promptTokens) * 1000) / sum((r) => r.promptMs))} tokens/s`,
    );
    log(
      `  writing    ${Math.round((sum((r) => r.outputTokens) * 1000) / sum((r) => r.outputMs))} tokens/s`,
    );
    log(`  10 entries ${((mean * 10) / 60000).toFixed(1)} min`);
  }

  // Dates and marks only: no entry text is written.
  const outFile =
    process.env.JOURNAL_EXTRACT_MARKS_PATH ??
    path.join(os.homedir(), '.aeternus', 'extraction-marks.json');
  await mkdir(path.dirname(outFile), { recursive: true, mode: 0o700 });
  await writeFile(
    outFile,
    JSON.stringify({ model, at: new Date().toISOString(), marked }, null, 2),
    { mode: 0o600 },
  );
  log(`\nMarks (dates and verdicts only) saved to ${outFile}`);
};

main().catch((err: Error) => {
  // eslint-disable-next-line no-console
  console.error(err.message);
  process.exit(1);
});
