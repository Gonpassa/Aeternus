import {
  EXERCISE_KINDS,
  MUSCLES,
  MUSCLE_PARTS,
  WORKOUT_SIDES,
  type ExerciseInput,
  type ExerciseKind,
  type ExerciseMuscles,
  type MuscleArea,
  type ExerciseRange,
  type PlanFile,
  type PlanFileExercise,
  type WorkoutSetRequest,
  type WorkoutSide,
} from '@nee3/shared-types';

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

const MAX_SETS = 20;
const MAX_NAME = 120;
const MAX_NOTE = 500;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const collapse = (value: string): string => value.trim().replace(/\s+/g, ' ');

const isWholeCount = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

// A plan file writes a range as "5" or "8-10".
export const parseRangeText = (text: unknown): ExerciseRange | null => {
  if (typeof text !== 'string') return null;
  const match = /^\s*(\d{1,4})\s*(?:-\s*(\d{1,4}))?\s*$/.exec(text);
  if (!match) return null;
  const min = Number(match[1]);
  const max = match[2] === undefined ? min : Number(match[2]);
  return min >= 1 && min <= max ? { min, max } : null;
};

// Only a lift with a weight keeps one; a bodyweight or timed exercise has none to ask for.
const hasWeight = (kind: ExerciseKind): boolean => kind === 'weight and reps';

// Each part id with the Muscle it belongs to.
const PART_MUSCLE = new Map<string, string>(
  Object.entries(MUSCLE_PARTS).flatMap(([muscle, parts]) =>
    parts.map((part): [string, string] => [part.id, muscle]),
  ),
);

const AREA_IDS: readonly string[] = [...MUSCLES.map((muscle) => muscle.id), ...PART_MUSCLE.keys()];

const parseMuscleList = (raw: unknown): Parsed<MuscleArea[]> => {
  if (!Array.isArray(raw) || !raw.every((id) => typeof id === 'string' && AREA_IDS.includes(id))) {
    return fail('Muscles must be a list of known muscle ids.');
  }
  if (new Set(raw).size !== raw.length) return fail('A muscle can be listed only once.');
  return { ok: true, value: raw as MuscleArea[] };
};

// Null is "not set": the client then uses its starter list for the name.
export const parseMuscles = (raw: unknown): Parsed<ExerciseMuscles | null> => {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (!isObject(raw)) return fail('Muscles must be an object with main and helps lists.');
  const main = parseMuscleList(raw.main);
  if (!main.ok) return main;
  const helps = parseMuscleList(raw.helps);
  if (!helps.ok) return helps;
  if (main.value.some((id) => helps.value.includes(id))) {
    return fail('A muscle cannot be both main and helping.');
  }
  // A Muscle id already means all of its parts, so a part beside it, in either list, is a
  // contradiction rather than a refinement.
  const listed = new Set<string>([...main.value, ...helps.value]);
  if ([...listed].some((id) => listed.has(PART_MUSCLE.get(id) ?? ''))) {
    return fail('A muscle part cannot be listed beside its own muscle.');
  }
  return { ok: true, value: { main: main.value, helps: helps.value } };
};

// The whole of an Exercise is validated each time, so a PATCH merges onto the stored row first
// and a half-edited Exercise (one-sided with no right sets) cannot be stored.
export const parseExerciseInput = (raw: unknown): Parsed<Required<ExerciseInput>> => {
  if (!isObject(raw)) return fail('An exercise must be an object.');
  const { name, kind, sets, setsRight, oneSideAtATime, range, weight, weightIsEach, note } = raw;
  const { targetWeight } = raw;
  const muscles = parseMuscles(raw.muscles);
  if (!muscles.ok) return muscles;
  if (typeof name !== 'string' || collapse(name) === '' || collapse(name).length > MAX_NAME) {
    return fail('An exercise needs a name of up to 120 characters.');
  }
  if (!(EXERCISE_KINDS as readonly unknown[]).includes(kind)) {
    return fail('An exercise kind must be weight and reps, reps or hold.');
  }
  const exerciseKind = kind as ExerciseKind;
  if (!isWholeCount(sets, 1, MAX_SETS)) return fail('Sets must be a whole number from 1 to 20.');
  const oneSided = oneSideAtATime === true;
  if (oneSided) {
    if (!isWholeCount(setsRight, 1, MAX_SETS)) {
      return fail('Right-side sets must be a whole number from 1 to 20.');
    }
  } else if (setsRight !== undefined && setsRight !== null) {
    return fail('Right-side sets belong to an exercise done one side at a time.');
  }
  if (
    !isObject(range) ||
    !isWholeCount(range.min, 1, 9999) ||
    !isWholeCount(range.max, 1, 9999) ||
    range.min > range.max
  ) {
    return fail('A range needs a minimum and a maximum, the minimum no higher.');
  }
  let storedWeight: number | null = null;
  if (weight !== undefined && weight !== null) {
    if (!hasWeight(exerciseKind)) return fail('Only a weight and reps exercise has a weight.');
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0 || weight > 2000) {
      return fail('A weight must be a positive number of pounds.');
    }
    storedWeight = weight;
  }
  let storedTarget: number | null = null;
  if (targetWeight !== undefined && targetWeight !== null) {
    if (!hasWeight(exerciseKind))
      return fail('Only a weight and reps exercise has a target weight.');
    if (
      typeof targetWeight !== 'number' ||
      !Number.isFinite(targetWeight) ||
      targetWeight <= 0 ||
      targetWeight > 2000
    ) {
      return fail('A target weight must be a positive number of pounds.');
    }
    storedTarget = targetWeight;
  }
  if (note !== undefined && note !== null && (typeof note !== 'string' || note.length > MAX_NOTE)) {
    return fail('A note must be text of up to 500 characters.');
  }
  const noteText = typeof note === 'string' && note.trim() !== '' ? note.trim() : null;
  return {
    ok: true,
    value: {
      name: collapse(name),
      kind: exerciseKind,
      sets,
      setsRight: oneSided ? (setsRight as number) : null,
      oneSideAtATime: oneSided,
      range: { min: range.min, max: range.max },
      weight: storedWeight,
      targetWeight: storedTarget,
      weightIsEach: hasWeight(exerciseKind) && weightIsEach === true,
      note: noteText,
      goesUpOnItsOwn: hasWeight(exerciseKind) && raw.goesUpOnItsOwn === true,
      muscles: muscles.value,
    },
  };
};

export const parseName = (raw: unknown): Parsed<string> => {
  const { name } = isObject(raw) ? raw : {};
  if (typeof name !== 'string' || collapse(name) === '' || collapse(name).length > MAX_NAME) {
    return fail('A name of up to 120 characters is required.');
  }
  return { ok: true, value: collapse(name) };
};

// Every id once: a duplicate would name the same row twice in an order.
export const parseIdList = (raw: unknown, field: string, minLength: number): Parsed<number[]> => {
  const list = isObject(raw) ? raw[field] : undefined;
  if (
    !Array.isArray(list) ||
    list.length < minLength ||
    list.length > 100 ||
    !list.every((id) => isWholeCount(id, 1, 2147483647)) ||
    new Set(list).size !== list.length
  ) {
    return fail(`${field} must be a list of distinct ids.`);
  }
  return { ok: true, value: list as number[] };
};

export const parseSlotRequest = (raw: unknown): Parsed<number> => {
  const { exerciseId } = isObject(raw) ? raw : {};
  if (!isWholeCount(exerciseId, 1, 2147483647)) return fail('exerciseId must be an exercise id.');
  return { ok: true, value: exerciseId };
};

const fileExerciseToInput = (raw: unknown, where: string): Parsed<Required<ExerciseInput>> => {
  if (!isObject(raw)) return fail(`${where}: an exercise must be an object.`);
  const file = raw as unknown as PlanFileExercise;
  const timed = file.kind === 'hold';
  const range = parseRangeText(timed ? file.seconds : file.reps);
  if (!range) {
    return fail(`${where}: ${timed ? 'seconds' : 'reps'} must read like 5 or 8-10.`);
  }
  const oneSided = file.oneSideAtATime === true;
  const parsed = parseExerciseInput({
    name: file.name,
    kind: file.kind,
    sets: oneSided ? file.setsLeft : file.sets,
    setsRight: oneSided ? file.setsRight : null,
    oneSideAtATime: oneSided,
    range,
    weight: file.weight,
    weightIsEach: file.weightIsEach,
    note: file.note,
    goesUpOnItsOwn: file.goesUpOnItsOwn,
  });
  return parsed.ok ? parsed : fail(`${where}: ${parsed.error}`);
};

export interface ParsedPlanFile {
  routines: { name: string; slots: Required<ExerciseInput>[] }[];
}

// A slot is one exercise; the whole file is checked before anything is stored.
export const parsePlanFile = (raw: unknown): Parsed<ParsedPlanFile> => {
  const file = raw as PlanFile;
  if (!isObject(raw) || !Array.isArray(file.routines) || file.routines.length === 0) {
    return fail('A plan file needs a list of routines.');
  }
  if (file.routines.length > 50) return fail('A plan file may hold up to 50 routines.');
  const routines: ParsedPlanFile['routines'] = [];
  for (const [r, routine] of file.routines.entries()) {
    const routineName = parseName(routine);
    if (!routineName.ok) return fail(`Routine ${r + 1}: ${routineName.error}`);
    if (!Array.isArray(routine.slots) || routine.slots.length > 100) {
      return fail(`${routineName.value}: slots must be a list.`);
    }
    const slots: Required<ExerciseInput>[] = [];
    for (const [s, slot] of routine.slots.entries()) {
      const where = `${routineName.value}, slot ${s + 1}`;
      if (!isObject(slot) || slot.exercise === undefined) {
        return fail(`${where}: a slot needs an exercise.`);
      }
      const exercise = fileExerciseToInput(slot.exercise, where);
      if (!exercise.ok) return exercise;
      slots.push(exercise.value);
    }
    routines.push({ name: routineName.value, slots });
  }
  return { ok: true, value: { routines } };
};

const MAX_CLIENT_ID = 64;

const isClientId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(value) && value.length <= MAX_CLIENT_ID;

const isTime = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(new Date(value).getTime());

// The body of one outbox item. The phone's ids and times are trusted only as far as being
// well formed; the exercise and routine are checked against the user's own rows, while the set
// number and side are only range-checked.
export const parseSetRequest = (raw: unknown): Parsed<WorkoutSetRequest> => {
  if (!isObject(raw) || !isObject(raw.workout)) return fail('A set must name its workout.');
  const { clientId, workout, exerciseId, setNumber, side, reps, weight, loggedAt } = raw;
  if (!isClientId(clientId) || !isClientId(workout.clientId)) {
    return fail(
      'A set and its workout need ids of 8 to 64 letters, digits, dashes or underscores.',
    );
  }
  const { routineId, startedAt } = workout;
  if (routineId !== null && !isWholeCount(routineId, 1, 2147483647)) {
    return fail('A workout routine must be an id or null.');
  }
  if (!isTime(startedAt) || !isTime(loggedAt)) return fail('Times must be ISO dates.');
  if (!isWholeCount(exerciseId, 1, 2147483647)) return fail('A set needs an exercise id.');
  if (!isWholeCount(setNumber, 1, MAX_SETS)) return fail('A set number is from 1 to 20.');
  if (!(WORKOUT_SIDES as readonly unknown[]).includes(side)) {
    return fail('A side is both, left or right.');
  }
  if (reps !== null && !isWholeCount(reps, 1, 9999)) {
    return fail('Reps must be a whole number from 1 to 9999, or null to empty the set.');
  }
  if (weight !== null && (typeof weight !== 'number' || !(weight > 0) || weight > 2000)) {
    return fail('A weight must be a positive number of pounds, or null.');
  }
  return {
    ok: true,
    value: {
      clientId,
      workout: { clientId: workout.clientId, routineId, startedAt },
      exerciseId,
      setNumber,
      side: side as WorkoutSide,
      reps,
      weight,
      loggedAt,
    },
  };
};

export const parseNewWeights = (raw: unknown): Parsed<Record<number, number>> => {
  const weights = isObject(raw) ? raw.newWeights : undefined;
  if (weights === undefined) return { ok: true, value: {} };
  if (!isObject(weights)) return fail('newWeights must map exercise ids to pounds.');
  const parsed: Record<number, number> = {};
  for (const [id, pounds] of Object.entries(weights)) {
    if (!/^\d+$/.test(id) || typeof pounds !== 'number' || !(pounds > 0) || pounds > 2000) {
      return fail('newWeights must map exercise ids to positive pounds.');
    }
    parsed[Number(id)] = pounds;
  }
  return { ok: true, value: parsed };
};
