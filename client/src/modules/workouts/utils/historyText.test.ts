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
  it('writes pounds, and nothing for an exercise with no weight', () => {
    expect(weightText(200)).toBe('200 lb');
    expect(weightText(null)).toBeNull();
  });
});
