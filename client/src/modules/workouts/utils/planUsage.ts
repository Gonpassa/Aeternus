import type { Exercise, Routine, WorkoutPlan } from '@nee3/shared-types';

const byName = (a: Exercise, b: Exercise): number => a.name.localeCompare(b.name);

// The library A to Z.
export const sortedExercises = (exercises: Exercise[]): Exercise[] => [...exercises].sort(byName);

// What a routine can still take: every library exercise it does not hold, A to Z.
export const exercisesNotIn = (plan: WorkoutPlan, routine: Routine): Exercise[] => {
  const held = new Set(routine.slots.map((slot) => slot.exerciseId));
  return sortedExercises(plan.exercises.filter((exercise) => !held.has(exercise.id)));
};

// The routines that use an exercise, in turn order.
export const routinesUsing = (plan: WorkoutPlan, exerciseId: number): Routine[] =>
  plan.routines.filter((routine) => routine.slots.some((slot) => slot.exerciseId === exerciseId));

// The exercise a save just created: the plan answers with the whole library, so it is the one
// id that was not there before.
export const addedExercise = (before: WorkoutPlan, after: WorkoutPlan): Exercise | undefined => {
  const known = new Set(before.exercises.map((exercise) => exercise.id));
  return after.exercises.find((exercise) => !known.has(exercise.id));
};
