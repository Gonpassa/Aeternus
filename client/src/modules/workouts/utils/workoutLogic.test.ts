import { describe, expect, it } from 'vitest';
import type { Exercise } from '@nee3/shared-types';
import {
  formatClock,
  setKey,
  setRows,
  startWorkout,
  tapSet,
  type ActiveWorkout,
} from './workoutLogic.ts';

const exercise = (overrides: Partial<Exercise>): Exercise => ({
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
  ...overrides,
});

const fresh = (): ActiveWorkout =>
  startWorkout(
    { id: 9, name: 'Back and chest', slots: [{ id: 1, exerciseIds: [1] }] },
    'workout-client-id-0001',
    new Date('2026-12-20T10:00:00Z'),
  );

const at = (seconds: number) => new Date(Date.UTC(2026, 11, 20, 10, 0, seconds));

// Intent (AETE-33): one tap logs the top of the range, each further tap takes a rep off, then
// the set is empty; every logged set starts the rest.
describe('tapSet reps', () => {
  const bench = exercise({});

  it('logs the top of the range, takes a rep off per tap, then empties', () => {
    let active = fresh();
    const seen: (number | null)[] = [];
    for (let i = 0; i < 6; i += 1) {
      const result = tapSet(active, bench, 1, 'both', at(i + 1));
      active = result.active;
      seen.push(result.request?.reps ?? null);
    }
    expect(seen).toEqual([5, 4, 3, 2, 1, null]);
    expect(active.sets).toEqual({});
  });

  it('starts the rest from the set’s own saved time, and an emptied set ends it', () => {
    const logged = tapSet(fresh(), bench, 1, 'both', at(30));
    expect(logged.active.rest).toEqual({
      since: at(30).toISOString(),
      label: 'Bench press · set 1 · 5 reps',
    });
    expect(logged.request?.loggedAt).toBe(at(30).toISOString());
    expect(logged.request?.weight).toBe(200);
    let { active } = logged;
    for (let i = 0; i < 5; i += 1) active = tapSet(active, bench, 1, 'both', at(40 + i)).active;
    expect(active.rest).toBeNull();
  });

  it('ends the rest of one set when the next set is tapped and starts its own', () => {
    const first = tapSet(fresh(), bench, 1, 'both', at(10)).active;
    const second = tapSet(first, bench, 2, 'both', at(200)).active;
    expect(second.rest?.since).toBe(at(200).toISOString());
  });

  it('stamps a second tap in the same instant after the first', () => {
    const first = tapSet(fresh(), bench, 1, 'both', at(5));
    const second = tapSet(first.active, bench, 1, 'both', at(5));
    expect(Date.parse(second.request?.loggedAt ?? '')).toBeGreaterThan(
      Date.parse(first.request?.loggedAt ?? ''),
    );
  });

  it('gives each set the same id every time, so a resend is the same set', () => {
    const { clientId: one } = tapSet(fresh(), bench, 3, 'both', at(5)).request ?? {};
    const again = tapSet(fresh(), bench, 3, 'both', at(9)).request?.clientId;
    expect(one).toBe(again);
    expect(one).toBe(`workout-client-id-0001-${setKey(1, 3, 'both')}`);
  });
});

describe('tapSet holds', () => {
  const plank = exercise({
    id: 2,
    name: 'Copenhagen plank',
    kind: 'hold',
    sets: 3,
    oneSideAtATime: true,
    setsRight: 3,
    range: { min: 20, max: 30 },
    weight: null,
  });

  it('starts a timer on one tap and logs the seconds held on the next', () => {
    const started = tapSet(fresh(), plank, 1, 'left', at(0));
    expect(started.request).toBeNull();
    expect(started.active.hold).toEqual({
      key: setKey(2, 1, 'left'),
      startedAt: at(0).toISOString(),
    });
    const logged = tapSet(started.active, plank, 1, 'left', at(24));
    expect(logged.request?.reps).toBe(24);
    expect(logged.active.hold).toBeNull();
  });

  it('starts rest only after the second half of a one-side set', () => {
    const left = tapSet(tapSet(fresh(), plank, 1, 'left', at(0)).active, plank, 1, 'left', at(25));
    expect(left.active.rest).toBeNull();
    const right = tapSet(
      tapSet(left.active, plank, 1, 'right', at(40)).active,
      plank,
      1,
      'right',
      at(66),
    );
    expect(right.active.rest?.since).toBe(at(66).toISOString());
  });
});

// Intent (AETE-33): the single-leg hip thrust has three sets on the left and four on the right,
// the fourth showing R only, and rest starts as soon as that lone half is logged.
describe('one side at a time', () => {
  const thrust = exercise({
    id: 3,
    name: 'Single-leg hip thrust',
    sets: 3,
    setsRight: 4,
    oneSideAtATime: true,
    range: { min: 8, max: 10 },
  });

  it('draws a left and a right half per set and an R only fourth set', () => {
    expect(setRows(thrust)).toEqual([
      { setNumber: 1, sides: ['left', 'right'] },
      { setNumber: 2, sides: ['left', 'right'] },
      { setNumber: 3, sides: ['left', 'right'] },
      { setNumber: 4, sides: ['right'] },
    ]);
  });

  it('starts rest at once for the extra right-side set, which has no left half to wait for', () => {
    const result = tapSet(fresh(), thrust, 4, 'right', at(50));
    expect(result.active.rest?.since).toBe(at(50).toISOString());
    expect(result.request?.reps).toBe(10);
  });
});

describe('formatClock', () => {
  it('counts up as minutes and seconds with no end', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(179_999)).toBe('2:59');
    expect(formatClock(180_000)).toBe('3:00');
    expect(formatClock(75 * 60_000)).toBe('75:00');
  });
});
