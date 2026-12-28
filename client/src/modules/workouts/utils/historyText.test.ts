import { describe, expect, it } from 'vitest';
import { repsText, weightGroups, weightText } from './historyText.ts';

// Intent (the captain, AETE-33): each card line reads like "Bench press, 200 lb, 5 5 5 5 5";
// one-side sets show L and R.
describe('repsText', () => {
  it('lists the reps of each set', () => {
    const sets = [5, 5, 5, 5, 4].map((reps) => ({ side: 'both' as const, reps, weight: 200 }));
    expect(repsText(sets)).toBe('5 5 5 5 4');
  });

  it('labels the left and right sets of a one-side exercise', () => {
    expect(
      repsText([
        { side: 'left', reps: 30, weight: null },
        { side: 'left', reps: 32, weight: null },
        { side: 'right', reps: 31, weight: null },
        { side: 'right', reps: 33, weight: null },
        { side: 'right', reps: 34, weight: null },
      ]),
    ).toBe('L 30 32 · R 31 33 34');
  });
});

describe('weightText', () => {
  it('writes pounds, each for dumbbells, and bodyweight for a reps-only line', () => {
    expect(weightText(200)).toBe('200 lb');
    expect(weightText(70, true, 'weight and reps')).toBe('70 lb each');
    expect(weightText(null, false, 'reps')).toBe('bodyweight');
  });

  it('writes nothing for a hold', () => {
    expect(weightText(null, false, 'hold')).toBeNull();
  });
});

// Intent (AETE-60): past workouts group a lift's sets by the weight each was done at.
describe('weightGroups', () => {
  it('groups sets by weight in the order the weights first appear', () => {
    const sets = [
      [200, 5],
      [200, 5],
      [185, 5],
      [200, 3],
    ].map(([weight, reps]) => ({
      side: 'both' as const,
      reps: reps as number,
      weight: weight as number,
    }));
    expect(weightGroups(sets).map((g) => [g.weight, repsText(g.sets)])).toEqual([
      [200, '5 5 3'],
      [185, '5'],
    ]);
  });
});
