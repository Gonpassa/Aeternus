import type { CreateGoalRequest, GoalMeasure, UpdateGoalRequest } from '@nee3/shared-types';

// Goals are plain text, as Notes are (ADR 0017): angle brackets a user types are their text,
// so there is no HTML allow-list here, only trimming.

const collapse = (value: string): string => value.trim().replace(/\s+/g, ' ');

// Absent, null and blank all become a null column: an untouched optional input arrives as "".
const oneLine = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const normalized = collapse(value);
  return normalized === '' ? null : normalized;
};

// The why, a check-in line and a closing note keep the line breaks the person typed.
export const multiline = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export const sanitizeMeasure = (measure: GoalMeasure): GoalMeasure => ({
  name: collapse(measure.name),
  unit: collapse(measure.unit),
  kind: measure.kind,
  start: measure.start,
  target: measure.target,
});

export interface SanitizedGoalFields {
  title: string;
  why: string | null;
  year: number | null;
  targetDate: string | null;
  targetName: string | null;
  planIf: string | null;
  planThen: string | null;
  measure: GoalMeasure | null;
}

export const sanitizeGoalInput = (input: CreateGoalRequest): SanitizedGoalFields => ({
  title: collapse(input.title),
  why: multiline(input.why),
  year: input.year ?? null,
  targetDate: input.targetDate ?? null,
  targetName: oneLine(input.targetName),
  planIf: oneLine(input.planIf),
  planThen: oneLine(input.planThen),
  measure: input.measure ? sanitizeMeasure(input.measure) : null,
});

// A field the request left out stays out, so the controller leaves its column alone.
export const sanitizeGoalUpdate = (input: UpdateGoalRequest): Partial<SanitizedGoalFields> => {
  const out: Partial<SanitizedGoalFields> = {};
  if (input.title !== undefined) out.title = collapse(input.title);
  if (input.why !== undefined) out.why = multiline(input.why);
  if (input.year !== undefined) out.year = input.year;
  if (input.targetDate !== undefined) out.targetDate = input.targetDate;
  if (input.targetName !== undefined) out.targetName = oneLine(input.targetName);
  if (input.planIf !== undefined) out.planIf = oneLine(input.planIf);
  if (input.planThen !== undefined) out.planThen = oneLine(input.planThen);
  if (input.measure !== undefined) {
    out.measure = input.measure ? sanitizeMeasure(input.measure) : null;
  }
  return out;
};

export const sanitizeMilestoneTitle = (title: string): string => collapse(title);
