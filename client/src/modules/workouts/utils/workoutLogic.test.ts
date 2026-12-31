import { describe, expect, it } from 'vitest';
import type { Exercise } from '@nee3/shared-types';
import {
  addExercise,
  editSet,
  formatClock,
  removeCard,
  resumeWorkout,
  setTodayWeight,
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
  muscles: null,
  ...overrides,
});

const fresh = (): ActiveWorkout =>
  startWorkout(
    { id: 9, name: 'Back and chest', slots: [{ id: 1, exerciseId: 1 }] },
    'workout-client-id-0001',
    new Date('2026-12-20T10:00:00Z'),
  );

const at = (seconds: number) => new Date(Date.UTC(2026, 11, 20, 10, 0, seconds));

// Intent: one tap logs the top of the range, each further tap takes a rep off, then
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
    expect(one).toBe('workout-client-id-0001-1-3-both');
  });
});

describe('tapSet holds', () => {
  const hold = exercise({
    id: 2,
    name: 'Side plank',
    kind: 'hold',
    sets: 3,
    oneSideAtATime: true,
    setsRight: 3,
    range: { min: 15, max: 25 },
    weight: null,
  });

  it('starts a timer on one tap and logs the seconds held on the next', () => {
    const started = tapSet(fresh(), hold, 1, 'left', at(0));
    expect(started.request).toBeNull();
    expect(started.active.hold).toEqual({
      key: setKey(2, 1, 'left'),
      startedAt: at(0).toISOString(),
    });
    const logged = tapSet(started.active, hold, 1, 'left', at(24));
    expect(logged.request?.reps).toBe(24);
    expect(logged.active.hold).toBeNull();
  });

  it('starts rest only after the second half of a one-side set', () => {
    const left = tapSet(tapSet(fresh(), hold, 1, 'left', at(0)).active, hold, 1, 'left', at(25));
    expect(left.active.rest).toBeNull();
    const right = tapSet(
      tapSet(left.active, hold, 1, 'right', at(40)).active,
      hold,
      1,
      'right',
      at(66),
    );
    expect(right.active.rest?.since).toBe(at(66).toISOString());
  });
});

// Intent: a one-side exercise can have more sets on the right than on the left, e.g. three and four,
// the fourth showing R only, and rest starts as soon as that lone half is logged.
describe('one side at a time', () => {
  const squat = exercise({
    id: 3,
    name: 'Split squat',
    sets: 3,
    setsRight: 4,
    oneSideAtATime: true,
    range: { min: 6, max: 8 },
  });

  it('draws a left and a right half per set and an R only fourth set', () => {
    expect(setRows(squat)).toEqual([
      { setNumber: 1, sides: ['left', 'right'] },
      { setNumber: 2, sides: ['left', 'right'] },
      { setNumber: 3, sides: ['left', 'right'] },
      { setNumber: 4, sides: ['right'] },
    ]);
  });

  it('starts rest at once for the extra right-side set, which has no left half to wait for', () => {
    const result = tapSet(fresh(), squat, 4, 'right', at(50));
    expect(result.active.rest?.since).toBe(at(50).toISOString());
    expect(result.request?.reps).toBe(8);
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

// Intent (AETE-60): the weight button changes the sets logged after it, and a logged set keeps
// the weight it was done at, a re-tap included.
describe('today’s weight', () => {
  const bench = exercise({});

  it('stamps later sets with today’s weight and leaves logged sets as they were', () => {
    const first = tapSet(fresh(), bench, 1, 'both', at(1));
    const changed = setTodayWeight(first.active, 1, 185);
    const second = tapSet(changed, bench, 2, 'both', at(2));
    expect(first.request?.weight).toBe(200);
    expect(second.request?.weight).toBe(185);
    expect(second.active.sets['1-1-both']?.weight).toBe(200);
    expect(second.active.sets['1-2-both']?.weight).toBe(185);
  });

  it('keeps a set’s own weight when it is tapped again', () => {
    const first = tapSet(fresh(), bench, 1, 'both', at(1));
    const changed = setTodayWeight(first.active, 1, 185);
    const again = tapSet(changed, bench, 1, 'both', at(2));
    expect(again.request).toMatchObject({ reps: 4, weight: 200 });
  });

  it('reads a workout stored before weights were kept as the plan’s weight', () => {
    const old = { ...fresh(), sets: { '1-1-both': { reps: 5, loggedAt: at(1).toISOString() } } };
    delete old.weights;
    const again = tapSet(old, bench, 1, 'both', at(2));
    expect(again.request?.weight).toBe(200);
    expect(tapSet(old, bench, 2, 'both', at(3)).request?.weight).toBe(200);
  });

  it('resumes each set’s weight and today’s weight from the server’s sets', () => {
    const routine = { id: 9, name: 'Back and chest', slots: [{ id: 1, exerciseId: 1 }] };
    const saved = (setNumber: number, weight: number) => ({
      clientId: `s${setNumber}`,
      exerciseId: 1,
      setNumber,
      side: 'both' as const,
      reps: 5,
      weight,
      loggedAt: at(setNumber).toISOString(),
    });
    const resumed = resumeWorkout(
      {
        clientId: 'workout-client-id-0001',
        routineId: 9,
        startedAt: at(0).toISOString(),
        sets: [saved(3, 185), saved(1, 200), saved(2, 200)],
      },
      routine,
    );
    expect(resumed.weights).toEqual({ 1: 185 });
    expect(resumed.sets['1-1-both']?.weight).toBe(200);
  });
});

// Intent (AETE-60): the set editor corrects any set's reps and weight with the same stamping
// and outbox request as a tap, without moving the rest of another set.
describe('editSet', () => {
  const bench = exercise({});

  it('writes reps above the top and this set’s own weight only', () => {
    const edited = editSet(fresh(), bench, 2, 'both', 8, 190, at(5));
    expect(edited.request).toMatchObject({ setNumber: 2, reps: 8, weight: 190 });
    expect(edited.active.weights).toEqual({});
  });

  it('starts the rest for a set that was empty and keeps it when a logged set is corrected', () => {
    const logged = editSet(fresh(), bench, 1, 'both', 5, 200, at(5));
    expect(logged.active.rest?.label).toBe('Bench press · set 1 · 5 reps');
    const other = tapSet(logged.active, bench, 2, 'both', at(60));
    const corrected = editSet(other.active, bench, 1, 'both', 6, 200, at(90));
    expect(corrected.active.rest).toEqual(other.active.rest);
    const fixed = editSet(logged.active, bench, 1, 'both', 6, 200, at(90));
    expect(fixed.active.rest).toEqual({
      since: at(5).toISOString(),
      label: 'Bench press · set 1 · 6 reps',
    });
  });

  it('empties a set when the reps are null', () => {
    const logged = editSet(fresh(), bench, 1, 'both', 5, 200, at(5));
    const cleared = editSet(logged.active, bench, 1, 'both', null, 200, at(6));
    expect(cleared.request?.reps).toBeNull();
    expect(cleared.active.sets).toEqual({});
    expect(cleared.active.rest).toBeNull();
  });
});

// Intent (AETE-109): an exercise added mid-workout is a card for today only, at the bottom, with
// its own id that no Slot has, and Remove from today takes it away.
describe('addExercise and removeCard', () => {
  it('appends an added card with the next unused negative slot id and keeps the routine', () => {
    const once = addExercise(fresh(), 7);
    const twice = addExercise(once, 8);
    expect(twice.cards).toEqual([
      { slotId: 1, exerciseId: 1 },
      { slotId: -1, exerciseId: 7, added: true },
      { slotId: -2, exerciseId: 8, added: true },
    ]);
  });

  it('does not reuse the id of a removed card that is not the last', () => {
    const three = addExercise(addExercise(addExercise(fresh(), 7), 8), 9);
    const gone = removeCard(three, -2);
    expect(addExercise(gone, 10).cards.map((card) => card.slotId)).toEqual([1, -1, -3, -4]);
  });

  it('ends a hold running on the removed card and keeps another exercise’s hold', () => {
    const hold = { key: '7-1-both', startedAt: at(1).toISOString() };
    const added = { ...addExercise(fresh(), 7), hold };
    expect(removeCard(added, -1).hold).toBeNull();
    expect(removeCard({ ...added, hold: { ...hold, key: '1-1-both' } }, -1).hold?.key).toBe(
      '1-1-both',
    );
  });

  it('drops only the card with that slot id', () => {
    const removed = removeCard(addExercise(fresh(), 7), -1);
    expect(removed.cards).toEqual([{ slotId: 1, exerciseId: 1 }]);
  });
});

// Intent (AETE-109): resuming on another device shows an added exercise's sets, never hiding them.
describe('resumeWorkout with an added exercise', () => {
  const routine = { id: 9, name: 'Back and chest', slots: [{ id: 1, exerciseId: 1 }] };
  const saved = (exerciseId: number, setNumber: number) => ({
    clientId: `s${exerciseId}-${setNumber}`,
    exerciseId,
    setNumber,
    side: 'both' as const,
    reps: 5,
    weight: 100,
    loggedAt: at(setNumber).toISOString(),
  });

  it('appends one added card per exercise with sets and no card', () => {
    const resumed = resumeWorkout(
      {
        clientId: 'workout-client-id-0001',
        routineId: 9,
        startedAt: at(0).toISOString(),
        sets: [saved(1, 1), saved(7, 1), saved(7, 2), saved(8, 1)],
      },
      routine,
    );
    expect(resumed.cards).toEqual([
      { slotId: 1, exerciseId: 1 },
      { slotId: -1, exerciseId: 7, added: true },
      { slotId: -2, exerciseId: 8, added: true },
    ]);
  });
});
