import { parsePlanFile, parseRangeText, parseExerciseInput } from './validation';
import { strongliftsPlan } from './strongliftsPlan';

// A plan file writes a range as text: "5" is a single target.
describe('parseRangeText', () => {
  it.each([
    ['5', { min: 5, max: 5 }],
    ['8-10', { min: 8, max: 10 }],
    [' 20 - 30 ', { min: 20, max: 30 }],
  ])('reads %p', (text, range) => {
    expect(parseRangeText(text)).toEqual(range);
  });

  it.each(['10-8', '0', 'five', '', '5-', 5])('refuses %p', (text) => {
    expect(parseRangeText(text)).toBeNull();
  });
});

describe('parseExerciseInput', () => {
  const squat = {
    name: ' Squat ',
    kind: 'weight and reps',
    sets: 5,
    range: { min: 5, max: 5 },
    weight: 45,
  };

  it('trims the name and defaults the flags off', () => {
    expect(parseExerciseInput(squat)).toEqual({
      ok: true,
      value: {
        name: 'Squat',
        kind: 'weight and reps',
        sets: 5,
        setsRight: null,
        oneSideAtATime: false,
        range: { min: 5, max: 5 },
        weight: 45,
        weightIsEach: false,
        targetWeight: null,
        note: null,
        goesUpOnItsOwn: false,
        muscles: null,
      },
    });
  });

  // AETE-91 (the captain chose ahead=target): a weight the lift is working towards.
  it('keeps a target weight only on a weight and reps exercise, above zero', () => {
    expect(parseExerciseInput({ ...squat, targetWeight: 225 })).toMatchObject({
      ok: true,
      value: { targetWeight: 225 },
    });
    expect(parseExerciseInput({ ...squat, targetWeight: 0 }).ok).toBe(false);
    expect(parseExerciseInput({ ...squat, targetWeight: '225' }).ok).toBe(false);
    expect(parseExerciseInput({ ...squat, kind: 'hold', weight: null, targetWeight: 225 }).ok).toBe(
      false,
    );
  });

  // AETE-65 spec 7: the PATCH accepts known ids, none repeated, none in both lists.
  it('keeps muscles that are known, distinct and in one list only', () => {
    const muscles = { main: ['chest'], helps: ['front-shoulders', 'triceps'] };
    expect(parseExerciseInput({ ...squat, muscles })).toMatchObject({
      ok: true,
      value: { muscles },
    });
    expect(parseExerciseInput({ ...squat, muscles: null })).toMatchObject({
      ok: true,
      value: { muscles: null },
    });
  });

  // Muscle parts request: a part id is accepted, but never beside its own Muscle.
  it('keeps part ids, in either list, beside whole Muscles of other names', () => {
    const muscles = {
      main: ['chest-upper'],
      helps: ['chest-lower', 'triceps-long', 'front-shoulders'],
    };
    expect(parseExerciseInput({ ...squat, muscles })).toMatchObject({
      ok: true,
      value: { muscles },
    });
  });

  it.each([
    ['in one list', { main: ['chest', 'chest-upper'], helps: [] }],
    ['across the two lists', { main: ['chest'], helps: ['chest-upper'] }],
    ['across the two lists the other way', { main: ['triceps-long'], helps: ['triceps'] }],
  ])('refuses a part beside its own Muscle %s', (_where, muscles) => {
    expect(parseExerciseInput({ ...squat, muscles }).ok).toBe(false);
  });

  it('refuses a part id that belongs to no Muscle', () => {
    expect(parseExerciseInput({ ...squat, muscles: { main: ['chest-top'], helps: [] } }).ok).toBe(
      false,
    );
  });

  it.each([
    ['an unknown id', { main: ['pecs'], helps: [] }],
    ['a repeat in one list', { main: ['chest', 'chest'], helps: [] }],
    ['an id in both lists', { main: ['chest'], helps: ['chest'] }],
    ['a missing list', { main: ['chest'] }],
    ['a list that is not a list', { main: 'chest', helps: [] }],
    ['not an object', 'chest'],
  ])('refuses muscles with %s', (_what, muscles) => {
    expect(parseExerciseInput({ ...squat, muscles }).ok).toBe(false);
  });

  it('wants right-side sets exactly when done one side at a time', () => {
    expect(parseExerciseInput({ ...squat, oneSideAtATime: true }).ok).toBe(false);
    expect(parseExerciseInput({ ...squat, setsRight: 3 }).ok).toBe(false);
    expect(parseExerciseInput({ ...squat, oneSideAtATime: true, setsRight: 4 }).ok).toBe(true);
  });

  it('gives a hold or a reps exercise no weight', () => {
    expect(parseExerciseInput({ ...squat, kind: 'hold' }).ok).toBe(false);
    expect(parseExerciseInput({ ...squat, kind: 'reps', weight: null }).ok).toBe(true);
  });

  it('refuses a range whose minimum is above its maximum', () => {
    expect(parseExerciseInput({ ...squat, range: { min: 9, max: 8 } }).ok).toBe(false);
  });
});

describe('parsePlanFile', () => {
  it('reads the generic StrongLifts plan', () => {
    const parsed = parsePlanFile(strongliftsPlan);
    expect(parsed.ok && parsed.value.routines.map((routine) => routine.name)).toEqual([
      'Workout A',
      'Workout B',
    ]);
  });

  it('reads a hold done one side at a time', () => {
    const parsed = parsePlanFile({
      routines: [
        {
          name: 'Core',
          slots: [
            {
              exercise: {
                name: 'Side plank',
                kind: 'hold',
                oneSideAtATime: true,
                setsLeft: 3,
                setsRight: 4,
                seconds: '20-30',
              },
            },
          ],
        },
      ],
    });
    expect(parsed.ok && parsed.value.routines[0]?.slots[0]).toMatchObject({
      name: 'Side plank',
      sets: 3,
      setsRight: 4,
      range: { min: 20, max: 30 },
    });
  });

  // A slot holds one exercise (CONTEXT.md, Slot), so a file slot that takes turns among several
  // is refused, naming the slot, rather than loading part of the plan.
  it('refuses a slot that takes turns among exercises', () => {
    const parsed = parsePlanFile({
      routines: [
        {
          name: 'Pull',
          slots: [
            {
              takeTurns: [
                { name: 'Pull-up', kind: 'reps', sets: 3, reps: '8' },
                { name: 'Lat pulldown', kind: 'weight and reps', sets: 3, reps: '8', weight: null },
              ],
            },
          ],
        },
      ],
    });
    expect(parsed).toEqual({ ok: false, error: 'Pull, slot 1: a slot needs an exercise.' });
  });

  it('names the slot that is wrong', () => {
    const parsed = parsePlanFile({
      routines: [{ name: 'Pull', slots: [{ exercise: { name: 'Row', kind: 'reps', sets: 3 } }] }],
    });
    expect(parsed).toEqual({ ok: false, error: 'Pull, slot 1: reps must read like 5 or 8-10.' });
  });

  it('refuses a file with no routines', () => {
    expect(parsePlanFile({ routines: [] }).ok).toBe(false);
    expect(parsePlanFile(null).ok).toBe(false);
  });
});
