import { findByUsername } from '../db/users';
import { createEntry, DuplicateEntryError } from '../db/entries';
import { pool } from '../db/index';
import {
  closeGoal,
  createCheckIn,
  createGoal,
  createReading,
  listGoalsByUser,
  listTrackersByGoal,
} from '../db/goals';
import type { TrackerInput } from '@nee3/shared-types';
import { countRoutines, importPlan } from '../db/workouts';
import { parsePlanFile } from '../modules/workouts/validation';
import { strongliftsPlan } from '../modules/workouts/strongliftsPlan';
import { NewEntry } from '../db/schema';
import config from '../config/default';

// This script writes synthetic journal content. Refuse to run against anything that
// isn't clearly a test database, so a missing/forgotten USE_TEST_DB flag can't seed
// fake entries into a real personal journal database.
if (!/test/i.test(config.databaseUrl)) {
  throw new Error(
    `Refusing to seed test entries into "${config.databaseUrl}" - it doesn't look like a test database. ` +
      'Run this via "npm run seed:test-entries" (which sets USE_TEST_DB=true) or set USE_TEST_DB=true / DATABASE_URL to a *_test database explicitly.',
  );
}

const SAMPLE_ENTRIES: Omit<NewEntry, 'userId'>[] = [
  {
    date: '2026-08-05',
    title: 'A slow start',
    primaryMood: 'calm',
    specificEmotion: 'content',
    content:
      'Woke up later than usual and let the morning unfold without a plan. Made coffee, sat by the window, and watched the street wake up. Nothing urgent today, which felt like its own kind of luxury.',
  },
  {
    date: '2026-08-07',
    title: 'Deadline nerves',
    primaryMood: 'anxious',
    specificEmotion: 'overwhelmed',
    content:
      'The project review is tomorrow and I still feel underprepared. Spent the evening rehearsing what I want to say, but my mind keeps circling back to everything that could go wrong. Trying to remind myself that I have done the work.',
  },
  {
    date: '2026-08-08',
    title: 'It went fine',
    primaryMood: 'happy',
    specificEmotion: 'relieved',
    content:
      'The review went better than I expected. A few tough questions, but nothing I could not handle. Celebrated with a walk around the block and an early dinner. Funny how the anticipation is always worse than the thing itself.',
  },
  {
    date: '2026-08-09',
    title: 'Rainy afternoon',
    primaryMood: 'sad',
    specificEmotion: 'wistful',
    content:
      'Rain all day, the kind that makes the apartment feel smaller. Found an old photo while looking for something else and spent longer than I meant to just looking at it. Some days are like that.',
  },
  {
    date: '2026-08-10',
    title: 'Small argument',
    primaryMood: 'angry',
    specificEmotion: 'frustrated',
    content:
      'Had a disagreement that probably did not need to become one. Said some things faster than I should have. We talked it through by the evening, but I want to be more careful about that next time.',
  },
  {
    date: '2026-08-11',
    title: 'Long walk, clearer head',
    primaryMood: 'calm',
    specificEmotion: 'grounded',
    content:
      'Took the long way home through the park. No music, no podcast, just walking. Whatever was tangled up in my head yesterday feels looser now. I should do this more often instead of waiting until I need it.',
  },
  {
    date: '2026-08-12',
    title: 'Good news',
    primaryMood: 'happy',
    specificEmotion: 'excited',
    content:
      'Got word today that the plans I had been quietly hoping for are actually happening. Told a couple of close friends and their reactions made it feel even more real. Want to remember this feeling.',
  },
];

interface SampleGoal {
  fields: Parameters<typeof createGoal>[0];
  milestones: { title: string; targetDate: string | null }[];
  checkIn?: {
    localDate: string;
    note: string;
    direction: 'closer' | 'held' | 'drifted';
  };
  trackers?: TrackerInput[];
  // `tracker` indexes `trackers` and defaults to the first; each value row is one field's
  // numbers, a pair giving left then right.
  readings?: { tracker?: number; localDate: string; values: number[][] }[];
  close?: { status: 'achieved' | 'let_go'; note: string };
}

// A mix that exercises every group on the Goals page: a dated goal with a number, a running
// total, a milestones-only goal, a Someday goal, and one of each way a goal ends.
const SAMPLE_GOALS = (userId: number): SampleGoal[] => [
  {
    fields: {
      userId,
      title: 'Run a marathon',
      why: 'To prove to myself I can train for something for months, not days.',
      year: 2027,
      targetDate: '2027-09-26',
      targetName: 'Race day',
      quote: 'You do not have to be fast. You have to keep showing up.',
    },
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
    readings: [{ localDate: '2026-12-20', values: [[16]] }],
    milestones: [
      { title: 'Run a 10k', targetDate: '2027-02-14' },
      { title: 'Run a half marathon', targetDate: '2027-04-25' },
      { title: 'Run a 32 km long run', targetDate: '2027-08-01' },
    ],
    checkIn: {
      localDate: '2026-12-20',
      note: '16 km along the river.',
      direction: 'closer',
    },
  },
  {
    fields: {
      userId,
      title: 'Read 24 books',
      why: 'Reading is where my best ideas start.',
      year: 2027,
      targetDate: null,
    },
    trackers: [
      {
        name: 'Books',
        fields: [
          {
            name: 'Books read',
            kind: 'count',
            progress: { kind: 'total', start: 0, target: 24 },
          },
        ],
      },
    ],
    readings: [{ localDate: '2026-12-20', values: [[3]] }],
    milestones: [],
    checkIn: {
      localDate: '2026-12-20',
      note: 'Finished the third.',
      direction: 'held',
    },
  },
  {
    fields: {
      userId,
      title: 'Restore my hip mobility',
      why: 'To squat and sit cross-legged without my hips complaining.',
      year: 2027,
      targetDate: null,
    },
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
    // One row per tracker field in order; a pair is [left, right].
    readings: [
      {
        localDate: '2026-11-15',
        values: [
          [15, 22],
          [30, 36],
        ],
      },
      {
        localDate: '2026-12-13',
        values: [
          [24, 30],
          [32, 38],
        ],
      },
    ],
    milestones: [{ title: 'Both hips at 30° of internal rotation', targetDate: null }],
  },
  {
    fields: {
      userId,
      title: 'Hold a conversation in Italian',
      why: 'To talk with friends in Rome without switching to English.',
      year: 2027,
      targetDate: '2027-10-15',
      targetName: 'A week in Rome',
    },
    milestones: [
      { title: 'Finish the beginner course', targetDate: null },
      { title: 'Order a whole meal in Italian', targetDate: null },
      { title: 'A week in Rome', targetDate: '2027-10-15' },
    ],
  },
  {
    fields: { userId, title: 'Learn to sail', year: null, targetDate: null },
    milestones: [],
  },
  {
    fields: {
      userId,
      title: 'Ship the Aeternus journal',
      why: 'To have a place of my own to write.',
      year: 2026,
      targetDate: null,
    },
    milestones: [],
    close: { status: 'achieved', note: 'Live since the autumn.' },
  },
  {
    fields: { userId, title: 'Learn the cello', year: 2026, targetDate: null },
    milestones: [],
    close: { status: 'let_go', note: 'It took time I wanted for other things.' },
  },
];

const seedGoals = async (userId: number): Promise<{ created: number; skipped: number }> => {
  const existing = new Set((await listGoalsByUser({ userId })).map((goal) => goal.title));
  let created = 0;
  let skipped = 0;
  for (const sample of SAMPLE_GOALS(userId)) {
    if (existing.has(sample.fields.title)) {
      skipped += 1;
    } else {
      // eslint-disable-next-line no-await-in-loop
      const goalId = await createGoal(sample.fields, sample.milestones, sample.trackers ?? []);
      if (sample.readings) {
        // eslint-disable-next-line no-await-in-loop
        const { trackers, fields } = await listTrackersByGoal({ goalId });
        for (const reading of sample.readings) {
          const tracker = trackers[reading.tracker ?? 0];
          const trackerFields = fields.filter((field) => field.trackerId === tracker?.id);
          if (!tracker) throw new Error('Sample reading names a tracker the goal does not have');
          // eslint-disable-next-line no-await-in-loop
          await createReading({
            trackerId: tracker.id,
            localDate: reading.localDate,
            values: reading.values.flatMap(([value, right], index) => {
              const field = trackerFields[index];
              return field && value !== undefined
                ? [{ fieldId: field.id, value, right: right ?? null }]
                : [];
            }),
          });
        }
      }
      if (sample.checkIn) {
        // eslint-disable-next-line no-await-in-loop
        await createCheckIn({ goalId, reading: null, ...sample.checkIn });
      }
      if (sample.close) {
        // eslint-disable-next-line no-await-in-loop
        await closeGoal({ id: goalId, userId, ...sample.close });
      }
      created += 1;
    }
  }
  return { created, skipped };
};

// The generic StrongLifts 5x5 plan, loaded only into an empty plan so a re-run adds nothing.
const seedWorkoutPlan = async (userId: number): Promise<boolean> => {
  if ((await countRoutines(userId)) > 0) return false;
  const parsed = parsePlanFile(strongliftsPlan);
  if (!parsed.ok) throw new Error(parsed.error);
  await importPlan(userId, parsed.value);
  return true;
};

const seed = async (): Promise<void> => {
  const username = process.argv[2] ?? 'test';
  const user = await findByUsername(username);
  if (!user) {
    throw new Error(`No user found with username "${username}"`);
  }

  let created = 0;
  let skipped = 0;

  for (const entry of SAMPLE_ENTRIES) {
    // eslint-disable-next-line no-await-in-loop
    try {
      // eslint-disable-next-line no-await-in-loop
      await createEntry({ ...entry, userId: user.id });
      created += 1;
    } catch (err) {
      if (err instanceof DuplicateEntryError) {
        skipped += 1;
      } else {
        throw err;
      }
    }
  }

  const goalCounts = await seedGoals(user.id);
  // eslint-disable-next-line no-console
  console.log(
    `Seeded goals for "${username}": ${goalCounts.created} created, ${goalCounts.skipped} skipped (already existed).`,
  );
  const planLoaded = await seedWorkoutPlan(user.id);
  // eslint-disable-next-line no-console
  console.log(
    `Seeded workout plan for "${username}": ${planLoaded ? 'loaded' : 'skipped (already has routines)'}.`,
  );
  // eslint-disable-next-line no-console
  console.log(
    `Seeded entries for "${username}": ${created} created, ${skipped} skipped (already existed).`,
  );
};

seed()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    void pool.end();
  });
