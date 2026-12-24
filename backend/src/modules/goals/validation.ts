import {
  GOAL_DIRECTIONS,
  GOAL_FILE_MAX_BYTES,
  GOAL_FILE_TYPES,
  GOAL_HOME_LIMIT,
  GOAL_MEASURE_KINDS,
  TRACKER_FIELD_KINDS,
  type TrackerFieldKind,
} from '@nee3/shared-types';

export type ValidationResult = { valid: true } | { valid: false; error: string };

const ok: ValidationResult = { valid: true };
const fail = (error: string): ValidationResult => ({ valid: false, error });

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

// Round-tripped through Date so a day the calendar does not have ("2027-02-31") is refused
// rather than quietly rolled into March.
export const isValidDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const isOptionalDate = (value: unknown): boolean =>
  value === undefined || value === null || isValidDate(value);

const isOptionalString = (value: unknown): boolean =>
  value === undefined || value === null || typeof value === 'string';

const MIN_YEAR = 2000;
const MAX_YEAR = 2200;

const isFieldKind = (value: unknown): value is TrackerFieldKind =>
  (TRACKER_FIELD_KINDS as readonly unknown[]).includes(value);

const validateProgress = (progress: unknown): ValidationResult => {
  if (typeof progress !== 'object' || progress === null) return fail('progress must be an object.');
  const { kind, start, target } = progress as Record<string, unknown>;
  if (!(GOAL_MEASURE_KINDS as readonly unknown[]).includes(kind)) {
    return fail('A progress kind must be latest or total.');
  }
  if (!Number.isFinite(start) || !Number.isFinite(target)) {
    return fail('Progress needs a numeric start and target.');
  }
  if (start === target) return fail('A progress start and target must differ.');
  return ok;
};

const validateTrackerField = (field: unknown): ValidationResult => {
  if (typeof field !== 'object' || field === null)
    return fail('A tracker field must be an object.');
  const { name, kind, unit, progress } = field as Record<string, unknown>;
  if (!isNonEmptyString(name)) return fail('A tracker field needs a name.');
  if (!isFieldKind(kind))
    return fail('A tracker field kind must be number, pair, count or duration.');
  if ((kind === 'number' || kind === 'pair') && !isNonEmptyString(unit)) {
    return fail('A number or pair field needs a unit.');
  }
  if (progress === undefined || progress === null) return ok;
  return validateProgress(progress);
};

// A tracker is a name and at least one field; across everything sent in one request, at most
// one field may drive progress. The goal's own existing progress field is checked by the caller.
export const validateTrackers = (trackers: unknown): ValidationResult => {
  if (trackers === undefined) return ok;
  if (!Array.isArray(trackers)) return fail('trackers must be a list.');
  let driving = 0;
  for (const tracker of trackers as unknown[]) {
    if (typeof tracker !== 'object' || tracker === null)
      return fail('A tracker must be an object.');
    const { name, fields } = tracker as Record<string, unknown>;
    if (!isNonEmptyString(name)) return fail('A tracker needs a name.');
    if (!Array.isArray(fields) || fields.length === 0) return fail('A tracker needs a field.');
    for (const field of fields as unknown[]) {
      const result = validateTrackerField(field);
      if (!result.valid) return result;
      if ((field as { progress?: unknown }).progress) driving += 1;
    }
  }
  if (driving > 1) return fail("Only one field can drive a goal's progress.");
  return ok;
};

// An edit lists every field of the tracker by id. Kinds and which field drives progress are
// fixed, so a field sends `progress` exactly when it already drives it.
export const validateTrackerUpdate = (
  input: { name?: unknown; fields?: unknown },
  stored: { id: number; kind: TrackerFieldKind; drivesProgress: boolean }[],
): ValidationResult => {
  if (!isNonEmptyString(input.name)) return fail('A tracker needs a name.');
  if (!Array.isArray(input.fields) || input.fields.length !== stored.length) {
    return fail('List every field of the tracker.');
  }
  const seen = new Set<unknown>();
  for (const entry of input.fields as unknown[]) {
    const { id, name, unit, progress } = (entry ?? {}) as Record<string, unknown>;
    const field = stored.find((candidate) => candidate.id === id);
    if (!field) return fail('A field must belong to this tracker.');
    if (seen.has(id)) return fail('A field can be listed only once.');
    seen.add(id);
    if (!isNonEmptyString(name)) return fail('A tracker field needs a name.');
    if ((field.kind === 'number' || field.kind === 'pair') && !isNonEmptyString(unit)) {
      return fail('A number or pair field needs a unit.');
    }
    if (field.drivesProgress !== (progress !== undefined && progress !== null)) {
      return fail('Progress belongs to the field that already drives it.');
    }
    if (field.drivesProgress) {
      const result = validateProgress(progress);
      if (!result.valid) return result;
    }
  }
  return ok;
};

const validateReadingValue = (
  kind: TrackerFieldKind,
  value: unknown,
  right: unknown,
): ValidationResult => {
  const sides = kind === 'pair' ? [value, right] : [value];
  if (!sides.every((side) => typeof side === 'number' && Number.isFinite(side))) {
    return fail(
      kind === 'pair' ? 'A pair needs a left and a right number.' : 'A value must be a number.',
    );
  }
  if (kind !== 'pair' && right !== undefined && right !== null) {
    return fail('Only a pair has a right side.');
  }
  if ((kind === 'count' || kind === 'duration') && sides.some((side) => (side as number) < 0)) {
    return fail('A count or duration cannot be negative.');
  }
  if (kind === 'count' && !Number.isInteger(value)) return fail('A count is a whole number.');
  return ok;
};

export const validateReadingInput = (
  input: { localDate?: unknown; values?: unknown },
  fields: { id: number; kind: TrackerFieldKind }[],
): ValidationResult => {
  if (!isValidDate(input.localDate)) return fail('A valid localDate is required.');
  if (!Array.isArray(input.values) || input.values.length === 0) {
    return fail('A reading needs at least one value.');
  }
  const seen = new Set<unknown>();
  for (const entry of input.values as unknown[]) {
    const { fieldId, value, right } = (entry ?? {}) as Record<string, unknown>;
    const field = fields.find((candidate) => candidate.id === fieldId);
    if (!field) return fail('A value must belong to a field of this tracker.');
    if (seen.has(fieldId)) return fail('A field can have only one value in a reading.');
    seen.add(fieldId);
    const result = validateReadingValue(field.kind, value, right);
    if (!result.valid) return result;
  }
  return ok;
};

// `partial` is the update shape: a missing title is fine there, a blank one is not.
const validateGoalFields = (
  input: {
    title?: unknown;
    why?: unknown;
    year?: unknown;
    targetDate?: unknown;
    targetName?: unknown;
    quote?: unknown;
    trackers?: unknown;
  },
  partial: boolean,
): ValidationResult => {
  if (input.title !== undefined || !partial) {
    if (!isNonEmptyString(input.title)) return fail('A title is required.');
  }
  if (
    !isOptionalString(input.why) ||
    !isOptionalString(input.targetName) ||
    !isOptionalString(input.quote)
  ) {
    return fail('why, targetName and quote must be text.');
  }
  if (input.year !== undefined && input.year !== null) {
    if (
      !Number.isInteger(input.year) ||
      (input.year as number) < MIN_YEAR ||
      (input.year as number) > MAX_YEAR
    ) {
      return fail('year must be a whole year, or null for Someday.');
    }
  }
  if (!isOptionalDate(input.targetDate)) return fail('targetDate must be a valid date.');
  return validateTrackers(input.trackers);
};

export const validateGoalInput = (input: {
  title?: unknown;
  why?: unknown;
  year?: unknown;
  targetDate?: unknown;
  targetName?: unknown;
  quote?: unknown;
  trackers?: unknown;
  milestones?: unknown;
}): ValidationResult => {
  const fields = validateGoalFields(input, false);
  if (!fields.valid) return fields;
  if (input.milestones === undefined) return ok;
  if (!Array.isArray(input.milestones)) return fail('milestones must be a list.');
  for (const milestone of input.milestones as unknown[]) {
    const result = validateMilestoneInput(
      (milestone ?? {}) as { title?: unknown; targetDate?: unknown },
    );
    if (!result.valid) return result;
  }
  return ok;
};

export const validateGoalUpdate = (
  input: Parameters<typeof validateGoalFields>[0],
): ValidationResult => validateGoalFields(input, true);

export const validateMilestoneInput = (input: {
  title?: unknown;
  targetDate?: unknown;
}): ValidationResult => {
  if (!isNonEmptyString(input.title)) return fail('A milestone title is required.');
  if (!isOptionalDate(input.targetDate)) return fail('targetDate must be a valid date.');
  return ok;
};

export const validateMilestoneUpdate = (input: {
  title?: unknown;
  targetDate?: unknown;
  done?: unknown;
}): ValidationResult => {
  if (input.title !== undefined && !isNonEmptyString(input.title)) {
    return fail('A milestone title cannot be blank.');
  }
  if (!isOptionalDate(input.targetDate)) return fail('targetDate must be a valid date.');
  if (input.done !== undefined && typeof input.done !== 'boolean') {
    return fail('done must be true or false.');
  }
  return ok;
};

// A check-in says something: a line, a number or a direction. Which of them is up to the
// person, but a blank one is not worth appending to a history that cannot be corrected. The
// number is the goal's progress field, so a goal with none has no number to record.
export const validateCheckInInput = (
  input: { localDate?: unknown; note?: unknown; reading?: unknown; direction?: unknown },
  goal: { progressKind: TrackerFieldKind | null },
): ValidationResult => {
  if (!isValidDate(input.localDate)) return fail('A valid localDate is required.');
  if (!isOptionalString(input.note)) return fail('note must be text.');
  const hasReading = input.reading !== undefined && input.reading !== null;
  if (hasReading) {
    if (goal.progressKind === null) return fail('This goal has no number to record.');
    const { value, right } = input.reading as Record<string, unknown>;
    const result = validateReadingValue(goal.progressKind, value, right);
    if (!result.valid) return result;
  }
  const hasDirection = input.direction !== undefined && input.direction !== null;
  if (hasDirection && !(GOAL_DIRECTIONS as readonly unknown[]).includes(input.direction)) {
    return fail('direction must be closer, held or drifted.');
  }
  if (!isNonEmptyString(input.note) && !hasReading && !hasDirection) {
    return fail('A check-in needs a line, a number or a direction.');
  }
  return ok;
};

export const validateCloseInput = (input: {
  status?: unknown;
  note?: unknown;
}): ValidationResult => {
  if (input.status !== 'achieved' && input.status !== 'let_go') {
    return fail('status must be achieved or let_go.');
  }
  if (!isNonEmptyString(input.note)) return fail('A note is required to close a goal.');
  return ok;
};

export const validateHomeInput = (input: { goalIds?: unknown }): ValidationResult => {
  const { goalIds } = input;
  if (!Array.isArray(goalIds)) return fail('goalIds must be a list.');
  if (goalIds.length > GOAL_HOME_LIMIT) {
    return fail(`At most ${GOAL_HOME_LIMIT} goals can be on home.`);
  }
  if (!goalIds.every((id) => Number.isInteger(id) && id > 0)) {
    return fail('goalIds must be goal ids.');
  }
  if (new Set(goalIds).size !== goalIds.length) return fail('goalIds must not repeat.');
  return ok;
};

export type AsOfResult = { valid: true; asOf: string } | { valid: false; error: string };

const todayUTC = (): string => new Date().toISOString().slice(0, 10);

export const parseAsOf = (query: { asOf?: unknown }): AsOfResult => {
  if (query.asOf === undefined) return { valid: true, asOf: todayUTC() };
  if (!isValidDate(query.asOf)) return { valid: false, error: 'asOf must be a valid date.' };
  return { valid: true, asOf: query.asOf };
};

// The most recent Sunday on or before `asOf`: the start of the week a check-in counts for.
export const mostRecentSunday = (asOf: string): string => {
  const day = new Date(`${asOf}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - day.getUTCDay());
  return day.toISOString().slice(0, 10);
};

// A link is opened from the goal page, so only a web address may be kept: a `javascript:` or
// `data:` address would run when clicked.
export const isWebAddress = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try {
    const { protocol } = new URL(value.trim());
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateLinkInput = (input: {
  title?: unknown;
  localDate?: unknown;
  url?: unknown;
}): ValidationResult => {
  if (!isNonEmptyString(input.title)) return fail('A link needs a title.');
  if (!isOptionalDate(input.localDate)) return fail('localDate must be a valid date.');
  if (!isWebAddress(input.url))
    return fail('A link needs a web address starting with http or https.');
  return ok;
};

const hasSignature = (data: Buffer, type: string): boolean =>
  type === 'application/pdf'
    ? data.subarray(0, 5).toString('latin1') === '%PDF-'
    : data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

// The content type a client declares is checked against the bytes, because the type is what the
// download is served as.
export const validateFileInput = (
  input: { title?: unknown; localDate?: unknown },
  file: { mimetype: string; buffer: Buffer } | undefined,
): ValidationResult => {
  if (!isNonEmptyString(input.title)) return fail('A file needs a title.');
  if (!isOptionalDate(input.localDate)) return fail('localDate must be a valid date.');
  if (!file) return fail('Choose a photo or a PDF.');
  if (!(GOAL_FILE_TYPES as readonly string[]).includes(file.mimetype)) {
    return fail('A file must be a JPEG photo or a PDF.');
  }
  if (file.buffer.length === 0) return fail('That file is empty.');
  if (file.buffer.length > GOAL_FILE_MAX_BYTES) return fail('A file can be at most 20 MB.');
  if (!hasSignature(file.buffer, file.mimetype))
    return fail('That file is not what its type says.');
  return ok;
};
