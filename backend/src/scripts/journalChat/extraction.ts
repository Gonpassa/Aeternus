import { MOOD_TAXONOMY } from '@nee3/shared-types';
import { JournalEntry } from './snapshot';

export const FIELDS = ['mood', 'themes', 'people', 'events'] as const;
export type Field = (typeof FIELDS)[number];

export interface Extraction {
  mood: { primary: string; specific: string };
  themes: string[];
  people: { name: string; relation: string }[];
  events: { what: string; when: string }[];
}

const PRIMARY_MOODS = Object.keys(MOOD_TAXONOMY);
const SPECIFIC_EMOTIONS = Object.values(MOOD_TAXONOMY).flat();

const text = { type: 'string' };
const listOf = (properties: Record<string, object>): object => ({
  type: 'array',
  items: {
    type: 'object',
    properties,
    required: Object.keys(properties),
  },
});

// The enums make the model choose from the app's own mood list instead of inventing words.
export const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    mood: {
      type: 'object',
      properties: {
        primary: { type: 'string', enum: PRIMARY_MOODS },
        specific: { type: 'string', enum: SPECIFIC_EMOTIONS },
      },
      required: ['primary', 'specific'],
    },
    themes: { type: 'array', items: text },
    people: listOf({ name: text, relation: text }),
    events: listOf({ what: text, when: text }),
  },
  required: ['mood', 'themes', 'people', 'events'],
};

export const systemPrompt = (): string =>
  [
    'You read one private journal entry and extract four things from it as JSON.',
    "mood: the writer's overall mood. Pick primary and specific from this list, where each specific emotion belongs to the primary mood in front of it:",
    ...Object.entries(MOOD_TAXONOMY).map(
      ([primary, specifics]) => `  ${primary}: ${specifics.join(', ')}`,
    ),
    'themes: up to five short topics the entry is about, one to three words each.',
    'people: everyone the writer mentions, with their name, or their role if unnamed, and their relation to the writer.',
    'events: things that happened, each in a short phrase, with when it happened if the entry says.',
    'Only use what the entry says. Return empty lists when nothing fits.',
  ].join('\n');

export const entryPrompt = (entry: JournalEntry): string =>
  `Date: ${entry.date}\nTitle: ${entry.title}\n\n${entry.text}`;

export const parseExtraction = (raw: string): Extraction => {
  const parsed = JSON.parse(raw) as Extraction;
  if (!PRIMARY_MOODS.includes(parsed.mood?.primary)) {
    throw new Error(`Model returned an unknown mood: ${String(parsed.mood?.primary)}`);
  }
  return parsed;
};

// A specific emotion filed under a different primary mood is the failure seen in the first timing run.
export const moodIsConsistent = ({ mood }: Extraction): boolean =>
  MOOD_TAXONOMY[mood.primary as keyof typeof MOOD_TAXONOMY]?.includes(mood.specific) ?? false;

export type Verdicts = Partial<Record<Field, boolean>>;

export interface FieldAgreement {
  right: number;
  marked: number;
}

export const agreement = (all: Verdicts[]): Record<Field, FieldAgreement> =>
  Object.fromEntries(
    FIELDS.map((field) => {
      const marks = all.map((v) => v[field]).filter((v): v is boolean => v !== undefined);
      return [field, { right: marks.filter(Boolean).length, marked: marks.length }];
    }),
  ) as Record<Field, FieldAgreement>;

// Spread evenly over the journal so the sample covers every period, not just the latest.
export const pickSample = (entries: JournalEntry[], count: number): JournalEntry[] => {
  if (entries.length <= count) return entries;
  return Array.from(
    { length: count },
    (_, i) => entries[Math.floor((i * entries.length) / count)]!,
  );
};
