import type { Exercise, WeightOutcome, WorkoutSide } from '@nee3/shared-types';

export const WEIGHT_STEP_LB = 5;
export const SHORT_WORKOUTS_FOR_LIGHTER = 3;

// The sets an Exercise has, in the order the workout screen draws them: a two-sided Exercise's
// sets are `both`; a one-side one has a left and a right half per set, then the right's extra
// sets alone.
export const expectedSets = (
  exercise: Pick<Exercise, 'sets' | 'setsRight' | 'oneSideAtATime'>,
): { setNumber: number; side: WorkoutSide }[] => {
  if (!exercise.oneSideAtATime) {
    return Array.from({ length: exercise.sets }, (_, i) => ({ setNumber: i + 1, side: 'both' }));
  }
  const slots: { setNumber: number; side: WorkoutSide }[] = [];
  const rightSets = exercise.setsRight ?? 0;
  for (let i = 1; i <= Math.max(exercise.sets, rightSets); i += 1) {
    if (i <= exercise.sets) slots.push({ setNumber: i, side: 'left' });
    if (i <= rightSets) slots.push({ setNumber: i, side: 'right' });
  }
  return slots;
};

const roundToFive = (pounds: number): number => Math.round(pounds / 5) * 5;

export interface Progression {
  outcome: WeightOutcome;
  weight: number | null;
  shortWorkoutsInARow: number;
}

// A weight rises only when every set reached the top of its range: a set below it, or left
// empty, keeps the weight, and the third such workout in a row takes 10% off, rounded to 5 lb.
// Only a lift marked to go up on its own is changed; any other lift that reached the top says
// so and leaves the new weight to the user.
export const progress = (input: {
  weight: number | null;
  goesUpOnItsOwn: boolean;
  shortWorkoutsInARow: number;
  everySetReachedTheTop: boolean;
}): Progression => {
  const { weight, goesUpOnItsOwn, shortWorkoutsInARow, everySetReachedTheTop } = input;
  if (weight === null) return { outcome: 'none', weight, shortWorkoutsInARow };
  if (!goesUpOnItsOwn) {
    return {
      outcome: everySetReachedTheTop ? 'add-load' : 'kept',
      weight,
      shortWorkoutsInARow,
    };
  }
  if (everySetReachedTheTop) {
    return { outcome: 'up', weight: weight + WEIGHT_STEP_LB, shortWorkoutsInARow: 0 };
  }
  const short = shortWorkoutsInARow + 1;
  if (short < SHORT_WORKOUTS_FOR_LIGHTER) {
    return { outcome: 'kept', weight, shortWorkoutsInARow: short };
  }
  return {
    outcome: 'lighter',
    weight: Math.max(WEIGHT_STEP_LB, roundToFive(weight * 0.9)),
    shortWorkoutsInARow: 0,
  };
};
