import { describe, expect, it } from 'vitest';
import type { ExerciseProgressEntry } from '@nee3/shared-types';
import { buildProgress, describeProgress, startedNowText, valueText } from './progressSeries.ts';

const lift = {
  kind: 'weight and reps' as const,
  oneSideAtATime: false,
  weight: 205,
  weightIsEach: false,
  targetWeight: null,
};
const set = (reps: number, weight: number | null, side: 'both' | 'left' | 'right' = 'both') => ({
  side,
  reps,
  weight,
});
const day = (clientId: string, startedAt: string, sets: ExerciseProgressEntry['sets']) => ({
  clientId,
  startedAt,
  sets,
});

// Intent (AETE-91, the captain): one point per workout, a lift's heaviest weight (or its
// estimated one-rep max), reps-only best set reps, holds the longest hold, L and R for one side.
describe('buildProgress', () => {
  const bench = [
    day('w1', '2026-12-01T15:00:00.000Z', [set(5, 200), set(5, 200), set(3, 200)]),
    day('w2', '2026-12-05T15:00:00.000Z', [set(5, 200), set(5, 205), set(4, 205)]),
  ];

  it('draws a lift’s heaviest weight per workout, with the plan weight as next', () => {
    const progress = buildProgress(lift, bench);
    expect(progress.series).toHaveLength(1);
    expect(progress.series[0]?.points.map((point) => point.value)).toEqual([200, 205]);
    expect(progress.unit).toBe('lb');
    expect(progress.next).toBe(205);
  });

  it('draws the best set’s weight x (1 + reps / 30) for e1rm, with no next or target', () => {
    const progress = buildProgress({ ...lift, targetWeight: 225 }, bench, 'e1rm');
    // 200 x (1 + 5/30) = 233.3; 205 x (1 + 5/30) = 239.2 beats 205 x (1 + 4/30) = 232.3.
    expect(progress.series[0]?.points.map((point) => point.value)).toEqual([233.3, 239.2]);
    expect(progress.next).toBeNull();
    expect(progress.target).toBeNull();
  });

  it('carries the target weight and reads dumbbells as each', () => {
    const progress = buildProgress({ ...lift, weightIsEach: true, targetWeight: 80 }, bench);
    expect(progress.target).toBe(80);
    expect(progress.unit).toBe('lb each');
  });

  it('leaves out a workout whose lift had no weight', () => {
    const progress = buildProgress(lift, [
      day('w0', '2026-11-28T15:00:00.000Z', [set(5, null)]),
      ...bench,
    ]);
    expect(progress.series[0]?.points.map((point) => point.clientId)).toEqual(['w1', 'w2']);
  });

  it('draws a weighted one-side lift as one line', () => {
    const progress = buildProgress({ ...lift, oneSideAtATime: true }, [
      day('w1', '2026-12-01T15:00:00.000Z', [set(8, 40, 'left'), set(8, 45, 'right')]),
    ]);
    expect(progress.series.map((one) => one.side)).toEqual(['both']);
    expect(progress.series[0]?.points[0]?.value).toBe(45);
  });

  it('draws best set reps for a reps-only exercise, with no next', () => {
    const progress = buildProgress({ ...lift, kind: 'reps', weight: null }, [
      day('w1', '2026-12-01T15:00:00.000Z', [set(8, null), set(7, null)]),
      day('w2', '2026-12-05T15:00:00.000Z', [set(10, null), set(8, null)]),
    ]);
    expect(progress.series[0]?.points.map((point) => point.value)).toEqual([8, 10]);
    expect(progress.unit).toBe('reps');
    expect(progress.next).toBeNull();
  });

  it('draws the longest hold, as left and right lines for one side at a time', () => {
    const progress = buildProgress({ ...lift, kind: 'hold', weight: null, oneSideAtATime: true }, [
      day('w1', '2026-12-01T15:00:00.000Z', [
        set(30, null, 'left'),
        set(32, null, 'left'),
        set(31, null, 'right'),
      ]),
      day('w2', '2026-12-05T15:00:00.000Z', [set(40, null, 'left'), set(35, null, 'right')]),
    ]);
    expect(progress.series.map((one) => [one.side, one.points.map((p) => p.value)])).toEqual([
      ['left', [32, 40]],
      ['right', [31, 35]],
    ]);
    expect(progress.unit).toBe('s');
  });

  it('describes start, now and next for a screen reader', () => {
    expect(describeProgress(buildProgress(lift, bench), 'Weight progress')).toBe(
      'Weight progress: started 200 lb, now 205 lb; next 205 lb',
    );
    expect(valueText(45, 's')).toBe('45 s');
  });
});

// Intent (AETE-91, the captain): "165 → 200 lb", "Best set 5 → 9 reps", "L 18 → 30 s · R 20 → 30 s".
describe('startedNowText', () => {
  const shape = { oneSideAtATime: false, weight: null, weightIsEach: false, targetWeight: null };
  const workout = (
    id: string,
    sets: { side: 'both' | 'left' | 'right'; reps: number; weight: number | null }[],
  ) => ({
    clientId: id,
    startedAt: `2026-12-0${id.slice(-1)}T15:00:00.000Z`,
    sets,
  });
  it('reads a lift, reps and a one-side hold', () => {
    const lifted = buildProgress({ ...shape, kind: 'weight and reps' }, [
      workout('w1', [{ side: 'both', reps: 5, weight: 165 }]),
      workout('w2', [{ side: 'both', reps: 5, weight: 200 }]),
    ]);
    expect(startedNowText(lifted)).toBe('165 → 200 lb');
    const reps = buildProgress({ ...shape, kind: 'reps' }, [
      workout('w1', [{ side: 'both', reps: 5, weight: null }]),
      workout('w2', [{ side: 'both', reps: 9, weight: null }]),
    ]);
    expect(startedNowText(reps)).toBe('Best set 5 → 9 reps');
    const hold = buildProgress({ ...shape, kind: 'hold', oneSideAtATime: true }, [
      workout('w1', [
        { side: 'left', reps: 18, weight: null },
        { side: 'right', reps: 20, weight: null },
      ]),
      workout('w2', [
        { side: 'left', reps: 30, weight: null },
        { side: 'right', reps: 30, weight: null },
      ]),
    ]);
    expect(startedNowText(hold)).toBe('L 18 → 30 s · R 20 → 30 s');
  });
});
