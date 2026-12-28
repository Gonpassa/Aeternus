import type { Exercise } from '@nee3/shared-types';

export const rangeText = ({ min, max }: Exercise['range']): string =>
  min === max ? `${min}` : `${min}–${max}`;

// The plan chip: "5×5 · 200 lb", "3×8 · 50 lb each", "L 3, R 4 × 8–10", "3×20–30 s a side". A
// weight of null reads "weight asked first time" rather than a zero. Without `withWeight` the
// chip ends at the sets and reps, as on the workout screen, whose weight button shows it.
export const planChip = (exercise: Exercise, withWeight = true): string => {
  const reps =
    exercise.kind === 'hold' ? `${rangeText(exercise.range)} s` : rangeText(exercise.range);
  const uneven = exercise.oneSideAtATime && exercise.setsRight !== exercise.sets;
  const base = uneven
    ? `L ${exercise.sets}, R ${exercise.setsRight} × ${reps}`
    : `${exercise.sets}×${reps}${exercise.oneSideAtATime ? ' a side' : ''}`;
  if (exercise.kind !== 'weight and reps') return base;
  if (exercise.weight === null) return `${base} · weight asked first time`;
  if (!withWeight) return base;
  return `${base} · ${exercise.weight} lb${exercise.weightIsEach ? ' each' : ''}`;
};
