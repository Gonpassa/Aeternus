import type {
  CreateGoalRequest,
  TrackerInput,
  UpdateGoalRequest,
  UpdateTrackerRequest,
  TrackerFieldKind,
} from '@nee3/shared-types';

// Goals are plain text, as Notes are (ADR 0017): angle brackets a user types are their text,
// so there is no HTML allow-list here, only trimming.

const collapse = (value: string): string => value.trim().replace(/\s+/g, ' ');

// Absent, null and blank all become a null column: an untouched optional input arrives as "".
const oneLine = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const normalized = collapse(value);
  return normalized === '' ? null : normalized;
};

// The why, the quote, a check-in line and a closing note keep the line breaks the person typed.
export const multiline = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

// A unit belongs to number and pair fields only; a count and a duration carry none.
export const sanitizeTrackers = (trackers: TrackerInput[] | undefined): TrackerInput[] =>
  (trackers ?? []).map((tracker) => ({
    name: collapse(tracker.name),
    fields: tracker.fields.map((field) => ({
      name: collapse(field.name),
      kind: field.kind,
      unit: field.kind === 'number' || field.kind === 'pair' ? collapse(field.unit ?? '') : null,
      progress: field.progress ?? null,
    })),
  }));

// The stored kinds decide which fields carry a unit, since an edit never sends a kind.
export const sanitizeTrackerUpdate = (
  input: UpdateTrackerRequest,
  stored: { id: number; kind: TrackerFieldKind }[],
): UpdateTrackerRequest => ({
  name: collapse(input.name),
  fields: input.fields.map((field) => {
    const { kind } = stored.find((candidate) => candidate.id === field.id) as { kind: string };
    return {
      id: field.id,
      name: collapse(field.name),
      unit: kind === 'number' || kind === 'pair' ? collapse(field.unit ?? '') : null,
      progress: field.progress,
    };
  }),
});

export interface SanitizedGoalFields {
  title: string;
  why: string | null;
  year: number | null;
  targetDate: string | null;
  targetName: string | null;
  quote: string | null;
}

export const sanitizeGoalInput = (input: CreateGoalRequest): SanitizedGoalFields => ({
  title: collapse(input.title),
  why: multiline(input.why),
  year: input.year ?? null,
  targetDate: input.targetDate ?? null,
  targetName: oneLine(input.targetName),
  quote: multiline(input.quote),
});

// A field the request left out stays out, so the controller leaves its column alone.
export const sanitizeGoalUpdate = (input: UpdateGoalRequest): Partial<SanitizedGoalFields> => {
  const out: Partial<SanitizedGoalFields> = {};
  if (input.title !== undefined) out.title = collapse(input.title);
  if (input.why !== undefined) out.why = multiline(input.why);
  if (input.year !== undefined) out.year = input.year;
  if (input.targetDate !== undefined) out.targetDate = input.targetDate;
  if (input.targetName !== undefined) out.targetName = oneLine(input.targetName);
  if (input.quote !== undefined) out.quote = multiline(input.quote);
  return out;
};

export const sanitizeMilestoneTitle = (title: string): string => collapse(title);

export const sanitizeLink = (input: {
  title: string;
  localDate?: string | null;
  url?: string;
}): { title: string; localDate: string | null; url: string } => ({
  title: collapse(input.title),
  localDate: oneLine(input.localDate),
  url: (input.url ?? '').trim(),
});

// The name only goes into a Content-Disposition header, so path parts, quotes and control
// characters are dropped rather than escaped.
export const sanitizeFileName = (name: string): string => {
  const base = name.split(/[\\/]/).pop() ?? '';
  const cleaned = base.replace(/[^\p{L}\p{N} ._()-]/gu, '').trim();
  return cleaned === '' ? 'file' : cleaned.slice(0, 120);
};
