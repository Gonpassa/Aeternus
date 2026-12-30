import { describe, expect, it } from 'vitest';
import type { Exercise, WorkoutPlan } from '@nee3/shared-types';
import { addedExercise, exercisesNotIn, routinesUsing, sortedExercises } from './planUsage.ts';

const exercise = (id: number, name: string): Exercise => ({
  id,
  name,
  kind: 'reps',
  sets: 3,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 8, max: 8 },
  weight: null,
  weightIsEach: false,
  targetWeight: null,
  note: null,
  goesUpOnItsOwn: false,
  muscles: null,
});

const plan: WorkoutPlan = {
  exercises: [exercise(1, 'Squat'), exercise(2, 'Bench press'), exercise(3, 'Row')],
  routines: [
    {
      id: 10,
      name: 'A',
      slots: [
        { id: 100, exerciseId: 1 },
        { id: 101, exerciseId: 2 },
      ],
    },
    { id: 11, name: 'B', slots: [{ id: 102, exerciseId: 1 }] },
  ],
};

// Add and Replace offer the library A to Z minus what the routine holds; an exercise names
// the routines using it.
describe('plan usage', () => {
  it('sorts the library A to Z', () => {
    expect(sortedExercises(plan.exercises).map((e) => e.name)).toEqual([
      'Bench press',
      'Row',
      'Squat',
    ]);
  });

  it('offers a routine only the exercises it does not hold', () => {
    const [a, b] = plan.routines;
    expect(exercisesNotIn(plan, a!).map((e) => e.name)).toEqual(['Row']);
    expect(exercisesNotIn(plan, b!).map((e) => e.name)).toEqual(['Bench press', 'Row']);
  });

  it('names the routines using an exercise, in turn order', () => {
    expect(routinesUsing(plan, 1).map((r) => r.name)).toEqual(['A', 'B']);
    expect(routinesUsing(plan, 3)).toEqual([]);
  });

  it('finds the exercise a save added to the library', () => {
    const after = { ...plan, exercises: [...plan.exercises, exercise(9, 'Spanish squat')] };
    expect(addedExercise(plan, after)?.name).toBe('Spanish squat');
    expect(addedExercise(plan, plan)).toBeUndefined();
  });
});
