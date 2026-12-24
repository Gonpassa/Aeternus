import { describe, expect, it } from 'vitest';
import type { Exercise } from '@nee3/shared-types';
import { summarizeExercise } from './exerciseSummary.ts';

const base: Exercise = {
  id: 1,
  name: 'Bench press',
  kind: 'weight and reps',
  sets: 5,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 5, max: 5 },
  weight: 200,
  weightIsEach: false,
  note: null,
  goesUpOnItsOwn: true,
};

// The chip an exercise wears on the plan page: sets, reps, then the weight.
describe('summarizeExercise', () => {
  it('writes sets, reps and weight', () => {
    expect(summarizeExercise(base)).toBe('5 x 5 200 lb');
  });

  it('marks dumbbells each and a range', () => {
    expect(
      summarizeExercise({
        ...base,
        sets: 3,
        range: { min: 8, max: 10 },
        weight: 50,
        weightIsEach: true,
      }),
    ).toBe('3 x 8-10 50 lb each');
  });

  it('says a null weight is asked the first time', () => {
    expect(summarizeExercise({ ...base, weight: null })).toBe('5 x 5, weight asked first time');
  });

  it('writes left and right sets of a hold in seconds', () => {
    expect(
      summarizeExercise({
        ...base,
        kind: 'hold',
        weight: null,
        oneSideAtATime: true,
        sets: 3,
        setsRight: 4,
        range: { min: 20, max: 30 },
      }),
    ).toBe('L 3 + R 4 x 20-30 s');
  });
});
