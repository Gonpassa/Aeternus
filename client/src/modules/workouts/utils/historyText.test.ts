import { describe, expect, it } from 'vitest';
import { repsText, weightText } from './historyText.ts';

// Intent (the captain, AETE-33): each card line reads like "Bench press, 200 lb, 5 5 5 5 5";
// one-side sets show L and R.
describe('repsText', () => {
  it('lists the reps of each set', () => {
    const sets = [5, 5, 5, 5, 4].map((reps) => ({ side: 'both' as const, reps }));
    expect(repsText(sets)).toBe('5 5 5 5 4');
  });

  it('labels the left and right sets of a one-side exercise', () => {
    expect(
      repsText([
        { side: 'left', reps: 30 },
        { side: 'left', reps: 32 },
        { side: 'right', reps: 31 },
        { side: 'right', reps: 33 },
        { side: 'right', reps: 34 },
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
