import { GOAL_DIRECTIONS, GOAL_HOME_LIMIT, GOAL_MEASURE_KINDS } from '@nee3/shared-types';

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

const validateMeasure = (measure: unknown): ValidationResult => {
  if (measure === undefined || measure === null) return ok;
  if (typeof measure !== 'object') return fail('measure must be an object.');
  const { name, unit, kind, start, target } = measure as Record<string, unknown>;
  if (!isNonEmptyString(name) || !isNonEmptyString(unit)) {
    return fail('A measure needs a name and a unit.');
  }
  if (!(GOAL_MEASURE_KINDS as readonly unknown[]).includes(kind)) {
    return fail('A measure kind must be latest or total.');
  }
  if (!Number.isFinite(start) || !Number.isFinite(target)) {
    return fail('A measure needs a numeric start and target.');
  }
  if (start === target) return fail('A measure start and target must differ.');
  return ok;
};

// A plan is "if <obstacle>, I will <action>": half of one says nothing, so the two arrive together.
const validatePlan = (input: { planIf?: unknown; planThen?: unknown }): ValidationResult => {
  if (!isOptionalString(input.planIf) || !isOptionalString(input.planThen)) {
    return fail('The plan must be text.');
  }
  const hasIf = isNonEmptyString(input.planIf);
  const hasThen = isNonEmptyString(input.planThen);
  if (hasIf !== hasThen) return fail('A plan needs both its if and its then.');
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
    planIf?: unknown;
    planThen?: unknown;
    measure?: unknown;
  },
  partial: boolean,
): ValidationResult => {
  if (input.title !== undefined || !partial) {
    if (!isNonEmptyString(input.title)) return fail('A title is required.');
  }
  if (!isOptionalString(input.why) || !isOptionalString(input.targetName)) {
    return fail('why and targetName must be text.');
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
  const plan = validatePlan(input);
  if (!plan.valid) return plan;
  return validateMeasure(input.measure);
};

export const validateGoalInput = (input: {
  title?: unknown;
  why?: unknown;
  year?: unknown;
  targetDate?: unknown;
  targetName?: unknown;
  planIf?: unknown;
  planThen?: unknown;
  measure?: unknown;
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
// person, but a blank one is not worth appending to a history that cannot be corrected.
export const validateCheckInInput = (
  input: { localDate?: unknown; note?: unknown; value?: unknown; direction?: unknown },
  goal: { hasMeasure: boolean },
): ValidationResult => {
  if (!isValidDate(input.localDate)) return fail('A valid localDate is required.');
  if (!isOptionalString(input.note)) return fail('note must be text.');
  const hasValue = input.value !== undefined && input.value !== null;
  if (hasValue && !Number.isFinite(input.value)) return fail('value must be a number.');
  if (hasValue && !goal.hasMeasure) return fail('This goal has no number to record.');
  const hasDirection = input.direction !== undefined && input.direction !== null;
  if (hasDirection && !(GOAL_DIRECTIONS as readonly unknown[]).includes(input.direction)) {
    return fail('direction must be closer, held or drifted.');
  }
  if (!isNonEmptyString(input.note) && !hasValue && !hasDirection) {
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
