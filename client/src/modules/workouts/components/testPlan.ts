import type { Exercise, WorkoutPlan } from '@nee3/shared-types';

export const exercise = (id: number, name: string, extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name,
  kind: 'weight and reps',
  sets: 5,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 5, max: 5 },
  weight: 200,
  weightIsEach: false,
  targetWeight: null,
  note: null,
  goesUpOnItsOwn: false,
  muscles: null,
  ...extra,
});

// A slice of a real plan: Bench press is in two routines, Squat in none.
export const plan: WorkoutPlan = {
  exercises: [
    exercise(1, 'Bench press', { goesUpOnItsOwn: true, note: 'Pause on the chest' }),
    exercise(2, 'Pull-up', { kind: 'reps', sets: 3, range: { min: 8, max: 10 }, weight: null }),
    exercise(3, 'Lat pulldown', { weight: 120 }),
    exercise(4, 'Squat'),
  ],
  routines: [
    {
      id: 10,
      name: 'Back and chest',
      slots: [
        { id: 100, exerciseId: 1 },
        { id: 101, exerciseId: 2 },
      ],
    },
    { id: 11, name: 'Legs', slots: [{ id: 102, exerciseId: 1 }] },
  ],
};
