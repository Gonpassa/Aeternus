import type { Exercise } from '@nee3/shared-types';

const rangeText = ({ min, max }: Exercise['range']): string =>
  min === max ? `${min}` : `${min}-${max}`;

// "5 x 5 200 lb", "3 x 8-10 50 lb each", "L 3 + R 4 x 20-30 s": the chip an exercise wears. A
// weight of null reads "weight asked first time" rather than a zero.
export const summarizeExercise = (exercise: Exercise): string => {
  const reps = rangeText(exercise.range);
  const sets = exercise.oneSideAtATime
    ? `L ${exercise.sets} + R ${exercise.setsRight}`
    : `${exercise.sets}`;
  if (exercise.kind === 'hold') return `${sets} x ${reps} s`;
  const base = `${sets} x ${reps}`;
  if (exercise.kind === 'reps') return base;
  if (exercise.weight === null) return `${base}, weight asked first time`;
  return `${base} ${exercise.weight} lb${exercise.weightIsEach ? ' each' : ''}`;
};
