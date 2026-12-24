import type { PlanFile } from '@nee3/shared-types';

// The generic StrongLifts 5x5 plan: two Routines that take turns, every lift going up on its
// own. It is the plan tests and the nee3_test seed load, in the shape of a plan file.
export const strongliftsPlan: PlanFile = {
  routines: [
    {
      name: 'Workout A',
      slots: [
        { exercise: lift('Squat', 5, 45) },
        { exercise: lift('Bench press', 5, 45) },
        { exercise: lift('Barbell row', 5, 65) },
      ],
    },
    {
      name: 'Workout B',
      slots: [
        { exercise: lift('Squat', 5, 45) },
        { exercise: lift('Overhead press', 5, 45) },
        { exercise: { ...lift('Deadlift', 1, 95) } },
      ],
    },
  ],
};

function lift(name: string, sets: number, weight: number) {
  return {
    name,
    kind: 'weight and reps' as const,
    sets,
    reps: '5',
    weight,
    goesUpOnItsOwn: true,
  };
}
