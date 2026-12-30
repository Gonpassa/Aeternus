import { describe, expect, it } from 'vitest';
import type { Exercise } from '@nee3/shared-types';
import { planChip } from './planChip.ts';

const bench: Exercise = {
  id: 1,
  name: 'Bench press',
  kind: 'weight and reps',
  sets: 5,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 5, max: 5 },
  weight: 200,
  weightIsEach: false,
  targetWeight: null,
  note: null,
  goesUpOnItsOwn: true,
  muscles: null,
};

// The chip on a plan row, as the workout screen writes it.
describe('planChip', () => {
  it('writes sets, reps and weight', () => {
    expect(planChip(bench)).toBe('5×5 · 200 lb');
  });

  it('marks dumbbells each', () => {
    expect(
      planChip({ ...bench, sets: 3, range: { min: 8, max: 8 }, weight: 50, weightIsEach: true }),
    ).toBe('3×8 · 50 lb each');
  });

  it('says a null weight is asked the first time', () => {
    expect(planChip({ ...bench, weight: null })).toBe('5×5 · weight asked first time');
  });

  it('writes left and right sets that differ', () => {
    expect(
      planChip({
        ...bench,
        kind: 'reps',
        weight: null,
        oneSideAtATime: true,
        sets: 3,
        setsRight: 4,
        range: { min: 8, max: 10 },
      }),
    ).toBe('L 3, R 4 × 8–10');
  });

  it('writes a hold in seconds, a side at a time', () => {
    expect(
      planChip({
        ...bench,
        kind: 'hold',
        weight: null,
        oneSideAtATime: true,
        sets: 3,
        setsRight: 3,
        range: { min: 20, max: 30 },
      }),
    ).toBe('3×20–30 s a side');
  });
});
