import type { Exercise, ExerciseMuscles, MuscleId, WorkoutPlan } from '@nee3/shared-types';
import { MUSCLES } from '@nee3/shared-types';

// Main muscles first, then the ones that help. Names are matched loosely (see `nameKey`).
const STARTER_LIST: [name: string, main: MuscleId[], helps: MuscleId[]][] = [
  ['Bench press', ['chest'], ['front-shoulders', 'triceps']],
  [
    'Barbell row',
    ['lats', 'upper-back'],
    ['rear-shoulders', 'biceps', 'forearms', 'lower-back', 'traps'],
  ],
  ['Incline dumbbell press', ['chest', 'front-shoulders'], ['triceps']],
  ['Pull-up', ['lats'], ['biceps', 'upper-back', 'forearms']],
  ['Single-leg hip thrust', ['glutes'], ['hamstrings', 'abductors']],
  ['Copenhagen plank', ['adductors', 'obliques'], ['abs']],
  ['Overhead press', ['front-shoulders'], ['side-shoulders', 'triceps', 'traps']],
  ['Triceps pulldown', ['triceps'], []],
  ['Overhead dumbbell press', ['front-shoulders'], ['side-shoulders', 'triceps']],
  ['Copenhagen adduction', ['adductors'], ['obliques']],
  ['Side plank with top-leg raise', ['abductors', 'obliques'], ['abs']],
  ['Standing cable hip external rotation', ['glutes'], ['abductors']],
  ['Half-kneeling hip flexor stretch', ['hip-flexors'], ['glutes']],
  ['Hip thrust', ['glutes'], ['hamstrings']],
  ['Bulgarian split squat', ['quads', 'glutes'], ['adductors', 'abductors']],
  ['Single-leg Romanian deadlift', ['hamstrings', 'glutes'], ['lower-back', 'abductors']],
  ['Slow step-down', ['quads'], ['glutes', 'abductors']],
  ['Leg extension', ['quads'], []],
  ['Adductor machine', ['adductors'], []],
  ['Abductor machine', ['abductors'], ['glutes']],
  ['Straight-leg calf raise', ['calves'], []],
  ['Bent-knee calf raise', ['calves'], []],
  ['Squat', ['quads', 'glutes'], ['adductors', 'hamstrings', 'lower-back']],
  ['Deadlift', ['hamstrings', 'glutes', 'lower-back'], ['traps', 'forearms', 'quads', 'lats']],
  ['Lat pulldown', ['lats'], ['biceps', 'upper-back', 'forearms']],
  ['Dumbbell curl', ['biceps'], ['forearms']],
  ['Lateral raise', ['side-shoulders'], ['traps']],
  ['Leg press', ['quads', 'glutes'], ['adductors', 'hamstrings']],
  ['Leg curl', ['hamstrings'], ['calves']],
  ['Push-up', ['chest'], ['front-shoulders', 'triceps', 'abs']],
  ['Dip', ['chest', 'triceps'], ['front-shoulders']],
  ['Face pull', ['rear-shoulders'], ['upper-back', 'traps', 'biceps']],
  ['Lunge', ['quads', 'glutes'], ['hamstrings', 'adductors']],
  ['Plank', ['abs'], ['obliques', 'front-shoulders', 'glutes']],
  ['Chin-up', ['lats', 'biceps'], ['upper-back', 'forearms']],
  ['Seated cable row', ['upper-back', 'lats'], ['biceps', 'rear-shoulders', 'forearms']],
  ['Shrug', ['traps'], ['forearms']],
  ['Crunch', ['abs'], ['obliques']],
  ['Dumbbell bench press', ['chest'], ['front-shoulders', 'triceps']],
  ['Romanian deadlift', ['hamstrings', 'glutes'], ['lower-back', 'forearms']],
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

export const nameOf = (id: MuscleId): string =>
  MUSCLES.find((muscle) => muscle.id === id)?.name ?? id;

export const hintOf = (id: MuscleId): string | undefined =>
  (MUSCLES.find((muscle) => muscle.id === id) as { hint?: string } | undefined)?.hint;

export type MuscleState = 'main' | 'helps' | 'rest';

export interface PlanMuscle {
  id: MuscleId;
  state: MuscleState;
  // The exercises in scope that work it hardest, and the ones where it only helps.
  mainIn: string[];
  helpsIn: string[];
}

// `routineId` null is the whole plan. A muscle is main if any exercise in scope has it main,
// else helping if any has it helping, else not worked; an exercise whose muscles are not
// known adds nothing.
export const planMuscles = (plan: WorkoutPlan, routineId: number | null): PlanMuscle[] => {
  const byId = new Map(plan.exercises.map((exercise) => [exercise.id, exercise]));
  const routines = plan.routines.filter(
    (routine) => routineId === null || routine.id === routineId,
  );
  const seen = new Set<number>();
  const inScope: Exercise[] = [];
  routines.forEach((routine) =>
    routine.slots.forEach((slot) => {
      const exercise = byId.get(slot.exerciseId);
      if (!exercise || seen.has(exercise.id)) return;
      seen.add(exercise.id);
      inScope.push(exercise);
    }),
  );
  return MUSCLES.map(({ id }) => {
    const mainIn: string[] = [];
    const helpsIn: string[] = [];
    inScope.forEach((exercise) => {
      const muscles = musclesFor(exercise);
      if (muscles?.main.includes(id)) mainIn.push(exercise.name);
      else if (muscles?.helps.includes(id)) helpsIn.push(exercise.name);
    });
    let state: MuscleState = 'rest';
    if (mainIn.length > 0) state = 'main';
    else if (helpsIn.length > 0) state = 'helps';
    return { id, state, mainIn, helpsIn };
  });
};

const stateIn = (muscles: ExerciseMuscles | null, id: MuscleId): MuscleState => {
  if (muscles?.main.includes(id)) return 'main';
  if (muscles?.helps.includes(id)) return 'helps';
  return 'rest';
};

// The figure's input: one state per muscle.
export const statesOf = (muscles: ExerciseMuscles | null): Record<MuscleId, MuscleState> =>
  Object.fromEntries(MUSCLES.map(({ id }) => [id, stateIn(muscles, id)])) as Record<
    MuscleId,
    MuscleState
  >;

export interface MuscleRow {
  label: string;
  state: MuscleState;
  ids: MuscleId[];
  // Said in place of the chips when the row is empty; without it the row reads "None".
  empty?: string;
  // Gives each chip its own colour, for a row that lists muscles in every state.
  stateOf?: (id: MuscleId) => MuscleState;
}

const idsIn = (state: MuscleState, states: Record<MuscleId, MuscleState>): MuscleId[] =>
  MUSCLES.filter(({ id }) => states[id] === state).map(({ id }) => id);

export const exerciseRows = (muscles: ExerciseMuscles | null): MuscleRow[] => {
  if (!muscles)
    return [{ label: 'Muscles', state: 'rest', ids: [], empty: 'Muscles not set yet.' }];
  const states = statesOf(muscles);
  return [
    { label: 'Works', state: 'main', ids: idsIn('main', states) },
    { label: 'Helps', state: 'helps', ids: idsIn('helps', states) },
  ];
};

export const planRows = (muscles: PlanMuscle[]): MuscleRow[] => {
  const states = Object.fromEntries(muscles.map((m) => [m.id, m.state])) as Record<
    MuscleId,
    MuscleState
  >;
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

export const MUSCLE_IDS: MuscleId[] = MUSCLES.map(({ id }) => id);

// Tapping a muscle while editing: main, then helping, then none.
export const nextState = (state: MuscleState): MuscleState =>
  ({ rest: 'main', main: 'helps', helps: 'rest' })[state] as MuscleState;

export const musclesOf = (states: Record<MuscleId, MuscleState>): ExerciseMuscles => ({
  main: idsIn('main', states),
  helps: idsIn('helps', states),
});
