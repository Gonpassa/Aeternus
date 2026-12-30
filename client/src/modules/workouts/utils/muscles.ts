import type {
  Exercise,
  ExerciseMuscles,
  MuscleArea,
  MuscleId,
  SplitMuscleId,
  WorkoutPlan,
} from '@nee3/shared-types';
import { MUSCLES, MUSCLE_PARTS } from '@nee3/shared-types';

// Main muscles first, then the ones that help. A split Muscle named by its own id means all of
// its parts. Names are matched loosely (see `nameKey`).
const STARTER_LIST: [name: string, main: MuscleArea[], helps: MuscleArea[]][] = [
  ['Bench press', ['chest-middle', 'chest-lower'], ['chest-upper', 'front-shoulders', 'triceps']],
  [
    'Barbell row',
    ['lats', 'upper-back'],
    ['rear-shoulders', 'biceps', 'forearms-flexors', 'lower-back', 'traps-middle', 'traps-lower'],
  ],
  ['Incline dumbbell press', ['chest-upper', 'front-shoulders'], ['chest-middle', 'triceps']],
  ['Pull-up', ['lats'], ['biceps', 'upper-back', 'forearms-flexors', 'traps-lower']],
  ['Single-leg hip thrust', ['glutes-max'], ['glutes-medius', 'hamstrings', 'abductors']],
  ['Copenhagen plank', ['adductors', 'obliques'], ['abs']],
  [
    'Overhead press',
    ['front-shoulders'],
    ['side-shoulders', 'triceps', 'traps-upper', 'chest-upper'],
  ],
  ['Triceps pulldown', ['triceps-lateral', 'triceps-medial'], ['triceps-long']],
  ['Overhead dumbbell press', ['front-shoulders'], ['side-shoulders', 'triceps', 'traps-upper']],
  ['Copenhagen adduction', ['adductors'], ['obliques']],
  ['Side plank with top-leg raise', ['abductors', 'glutes-medius', 'obliques'], ['abs']],
  ['Standing cable hip external rotation', ['glutes-max'], ['glutes-medius', 'abductors']],
  ['Half-kneeling hip flexor stretch', ['hip-flexors'], ['glutes-max']],
  ['Hip thrust', ['glutes-max'], ['hamstrings', 'glutes-medius']],
  [
    'Bulgarian split squat',
    ['quads-outer', 'quads-inner', 'glutes-max'],
    ['quads-rectus', 'glutes-medius', 'adductors', 'abductors'],
  ],
  [
    'Single-leg Romanian deadlift',
    ['hamstrings', 'glutes-max'],
    ['lower-back', 'glutes-medius', 'abductors'],
  ],
  [
    'Slow step-down',
    ['quads-outer', 'quads-inner'],
    ['quads-rectus', 'glutes-max', 'glutes-medius', 'abductors'],
  ],
  ['Leg extension', ['quads'], []],
  ['Adductor machine', ['adductors'], []],
  ['Abductor machine', ['abductors', 'glutes-medius'], ['glutes-max']],
  ['Straight-leg calf raise', ['calves-gastroc'], ['calves-soleus']],
  ['Bent-knee calf raise', ['calves-soleus'], ['calves-gastroc']],
  [
    'Squat',
    ['quads-outer', 'quads-inner', 'glutes-max'],
    ['quads-rectus', 'adductors', 'hamstrings', 'lower-back'],
  ],
  ['Dip', ['chest-lower', 'triceps'], ['chest-middle', 'front-shoulders']],
  [
    'Push-up',
    ['chest-middle', 'chest-lower'],
    ['chest-upper', 'front-shoulders', 'triceps', 'abs'],
  ],
  ['Dumbbell curl', ['biceps'], ['forearms-flexors']],
  ['Chin-up', ['lats', 'biceps'], ['upper-back', 'forearms-flexors', 'traps-lower']],
  ['Shrug', ['traps-upper'], ['traps-middle', 'forearms-flexors']],
  ['Face pull', ['rear-shoulders'], ['upper-back', 'traps-middle', 'traps-lower', 'biceps']],
  ['Overhead triceps extension', ['triceps-long'], ['triceps-lateral', 'triceps-medial']],
  ['Incline dumbbell curl', ['biceps-long'], ['biceps-short', 'forearms-flexors']],
  ['Preacher curl', ['biceps-short'], ['biceps-long', 'forearms-flexors']],
  [
    'Deadlift',
    ['hamstrings', 'glutes-max', 'lower-back'],
    ['traps', 'forearms-flexors', 'quads', 'lats'],
  ],
  ['Lat pulldown', ['lats'], ['biceps', 'upper-back', 'forearms-flexors', 'traps-lower']],
  ['Lateral raise', ['side-shoulders'], ['traps-upper']],
  [
    'Leg press',
    ['quads-outer', 'quads-inner', 'glutes-max'],
    ['quads-rectus', 'adductors', 'hamstrings'],
  ],
  ['Leg curl', ['hamstrings'], ['calves-gastroc']],
  [
    'Lunge',
    ['quads-outer', 'quads-inner', 'glutes-max'],
    ['quads-rectus', 'glutes-medius', 'hamstrings', 'adductors'],
  ],
  ['Plank', ['abs'], ['obliques', 'front-shoulders', 'glutes-max']],
  [
    'Seated cable row',
    ['upper-back', 'lats'],
    ['biceps', 'rear-shoulders', 'forearms-flexors', 'traps-middle'],
  ],
  ['Crunch', ['abs-upper'], ['abs-lower', 'obliques']],
  [
    'Dumbbell bench press',
    ['chest-middle', 'chest-lower'],
    ['chest-upper', 'front-shoulders', 'triceps'],
  ],
  ['Romanian deadlift', ['hamstrings', 'glutes-max'], ['lower-back', 'forearms-flexors']],
];

// "Pull-up", " pull up " and "Pull-Up." name the same lift.
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const STARTER = new Map<string, ExerciseMuscles>(
  STARTER_LIST.map(([name, main, helps]) => [nameKey(name), { main, helps }]),
);

// The muscles saved on the exercise win; an exercise with none saved falls back to the
// starter list by name; a name on neither list has no muscles yet.
export const musclesFor = (exercise: Pick<Exercise, 'name' | 'muscles'>): ExerciseMuscles | null =>
  exercise.muscles ?? STARTER.get(nameKey(exercise.name)) ?? null;

const isSplit = (id: MuscleId): id is SplitMuscleId => id in MUSCLE_PARTS;

interface AreaInfo {
  id: MuscleArea;
  name: string;
  hint?: string;
  muscle: MuscleId;
}

const wholeInfo = (muscle: (typeof MUSCLES)[number]): AreaInfo => ({
  id: muscle.id,
  name: muscle.name,
  hint: (muscle as { hint?: string }).hint,
  muscle: muscle.id,
});

const INFO = new Map<MuscleArea, AreaInfo>();
MUSCLES.forEach((muscle) => INFO.set(muscle.id, wholeInfo(muscle)));
(Object.keys(MUSCLE_PARTS) as SplitMuscleId[]).forEach((muscle) =>
  MUSCLE_PARTS[muscle].forEach((part) =>
    INFO.set(part.id, {
      id: part.id,
      name: part.name,
      hint: (part as { hint?: string }).hint,
      muscle,
    }),
  ),
);

// The areas the figure draws: a split Muscle's parts, never the Muscle itself.
export const MUSCLE_AREAS: MuscleArea[] = MUSCLES.flatMap(({ id }): MuscleArea[] =>
  isSplit(id) ? MUSCLE_PARTS[id].map((part) => part.id) : [id],
);

export const nameOf = (id: MuscleArea): string => INFO.get(id)?.name ?? id;

export const hintOf = (id: MuscleArea): string | undefined => INFO.get(id)?.hint;

// The Muscle an area belongs to; a whole Muscle belongs to itself.
export const muscleOf = (id: MuscleArea): MuscleId => INFO.get(id)?.muscle ?? (id as MuscleId);

// An area is covered by a Muscle id (all its parts) or by its own id.
export const covers = (saved: MuscleArea, area: MuscleArea): boolean =>
  saved === area || saved === muscleOf(area);

// The figure's areas a saved id stands for: a Muscle's parts, or the area itself.
export const areasOf = (id: MuscleArea): MuscleArea[] =>
  MUSCLE_AREAS.filter((area) => covers(id, area));

export type MuscleState = 'main' | 'helps' | 'rest';

export type AreaStates = Record<MuscleArea, MuscleState>;

export interface PlanMuscle {
  id: MuscleArea;
  state: MuscleState;
  // The exercises in scope that work it hardest, and the ones where it only helps.
  mainIn: string[];
  helpsIn: string[];
}

const stateIn = (muscles: ExerciseMuscles | null, area: MuscleArea): MuscleState => {
  if (muscles?.main.some((saved) => covers(saved, area))) return 'main';
  if (muscles?.helps.some((saved) => covers(saved, area))) return 'helps';
  return 'rest';
};

// Saved lists to one state per area; a Muscle id gives each of its parts the state, and main
// wins over helps.
export const expand = (muscles: ExerciseMuscles | null): AreaStates =>
  Object.fromEntries(MUSCLE_AREAS.map((area) => [area, stateIn(muscles, area)])) as AreaStates;

// One state per area back to the lists to save: a split Muscle whose parts share a state is
// stored as the Muscle id, otherwise each part by its own id.
export const compact = (states: AreaStates): ExerciseMuscles => {
  const main: MuscleArea[] = [];
  const helps: MuscleArea[] = [];
  const into = { main, helps, rest: [] as MuscleArea[] };
  MUSCLES.forEach(({ id }) => {
    const areas = isSplit(id) ? MUSCLE_PARTS[id].map((part) => part.id) : [id];
    const first = states[areas[0]!];
    if (isSplit(id) && areas.every((area) => states[area] === first)) into[first].push(id);
    else areas.forEach((area) => into[states[area]].push(area));
  });
  return { main, helps };
};

// `routineId` null is the whole plan. An area is main if any exercise in scope has it main,
// else helping if any has it helping, else not worked; an exercise whose muscles are not
// known adds nothing.
export const planMuscles = (plan: WorkoutPlan, routineId: number | null): PlanMuscle[] => {
  const byId = new Map(plan.exercises.map((exercise) => [exercise.id, exercise]));
  const routines = plan.routines.filter(
    (routine) => routineId === null || routine.id === routineId,
  );
  const seen = new Set<number>();
  const inScope: { name: string; states: AreaStates | null }[] = [];
  routines.forEach((routine) =>
    routine.slots.forEach((slot) => {
      const exercise = byId.get(slot.exerciseId);
      if (!exercise || seen.has(exercise.id)) return;
      seen.add(exercise.id);
      const muscles = musclesFor(exercise);
      inScope.push({ name: exercise.name, states: muscles ? expand(muscles) : null });
    }),
  );
  return MUSCLE_AREAS.map((id) => {
    const mainIn: string[] = [];
    const helpsIn: string[] = [];
    inScope.forEach(({ name, states }) => {
      if (states?.[id] === 'main') mainIn.push(name);
      else if (states?.[id] === 'helps') helpsIn.push(name);
    });
    let state: MuscleState = 'rest';
    if (mainIn.length > 0) state = 'main';
    else if (helpsIn.length > 0) state = 'helps';
    return { id, state, mainIn, helpsIn };
  });
};

// A plan's reading of one chip or label: for a whole Muscle, the exercises of all its parts, so
// a label never names only the first part's exercises.
export const planMuscleOf = (muscles: PlanMuscle[], id: MuscleArea): PlanMuscle => {
  const areas = new Set(areasOf(id));
  const covered = muscles.filter((muscle) => areas.has(muscle.id));
  const mainIn = [...new Set(covered.flatMap((muscle) => muscle.mainIn))];
  const helpsIn = [...new Set(covered.flatMap((muscle) => muscle.helpsIn))];
  let state: MuscleState = 'rest';
  if (mainIn.length > 0) state = 'main';
  else if (helpsIn.length > 0) state = 'helps';
  return { id, state, mainIn, helpsIn };
};

export interface MuscleRow {
  label: string;
  state: MuscleState;
  ids: MuscleArea[];
  // Said in place of the chips when the row is empty; without it the row reads "None".
  empty?: string;
  // Gives each chip its own colour, for a row that lists muscles in every state.
  stateOf?: (id: MuscleArea) => MuscleState;
}

// The chips for one state: a Muscle's name when all its parts are in it, else its parts there.
const idsIn = (state: MuscleState, states: AreaStates): MuscleArea[] =>
  MUSCLES.flatMap(({ id }): MuscleArea[] => {
    if (!isSplit(id)) return states[id] === state ? [id] : [];
    const parts = MUSCLE_PARTS[id].map((part) => part.id);
    if (parts.every((part) => states[part] === state)) return [id];
    return parts.filter((part) => states[part] === state);
  });

export const exerciseRows = (muscles: ExerciseMuscles | null): MuscleRow[] => {
  if (!muscles)
    return [{ label: 'Muscles', state: 'rest', ids: [], empty: 'Muscles not set yet.' }];
  const states = expand(muscles);
  return [
    { label: 'Works', state: 'main', ids: idsIn('main', states) },
    { label: 'Helps', state: 'helps', ids: idsIn('helps', states) },
  ];
};

export const planRows = (muscles: PlanMuscle[]): MuscleRow[] => {
  const states = Object.fromEntries(muscles.map((m) => [m.id, m.state])) as AreaStates;
  return [
    { label: 'Main work', state: 'main', ids: idsIn('main', states) },
    { label: 'Only helps', state: 'helps', ids: idsIn('helps', states) },
    {
      label: 'Not worked',
      state: 'rest',
      ids: idsIn('rest', states),
      empty: 'None. Every muscle on the figure gets some work.',
    },
  ];
};

// Change muscles lists every area: the whole Muscles that are not split in one row, and each
// split Muscle's parts in a row named for it.
export const editRows = (states: AreaStates): MuscleRow[] => {
  const stateOf = (id: MuscleArea) => states[id];
  const whole = MUSCLES.filter(({ id }) => !isSplit(id)).map(({ id }) => id);
  return [
    { label: 'Muscles', state: 'rest', ids: whole, stateOf },
    ...MUSCLES.filter(({ id }) => isSplit(id)).map(({ id, name }) => ({
      label: name,
      state: 'rest' as const,
      ids: MUSCLE_PARTS[id as SplitMuscleId].map((part) => part.id) as MuscleArea[],
      stateOf,
    })),
  ];
};

// Tapping a muscle while editing: main, then helping, then none.
export const nextState = (state: MuscleState): MuscleState =>
  ({ rest: 'main', main: 'helps', helps: 'rest' })[state] as MuscleState;
