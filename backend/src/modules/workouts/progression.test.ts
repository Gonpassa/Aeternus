import { expectedSets, progress } from './progression';

// Intent: a weight goes up only when every set of the finished workout
// reached the top of its range, and three such workouts in a row take 10% off.
describe('progress', () => {
  const bench = { weight: 200, goesUpOnItsOwn: true, shortWorkoutsInARow: 0 };

  it('adds 5 lb when every set reached the top', () => {
    expect(progress({ ...bench, everySetReachedTheTop: true })).toEqual({
      outcome: 'up',
      weight: 205,
      shortWorkoutsInARow: 0,
    });
  });

  it('keeps the weight when one set was short and counts the workout', () => {
    expect(progress({ ...bench, everySetReachedTheTop: false })).toEqual({
      outcome: 'kept',
      weight: 200,
      shortWorkoutsInARow: 1,
    });
  });

  it('still only keeps the weight on the second short workout in a row', () => {
    expect(progress({ ...bench, shortWorkoutsInARow: 1, everySetReachedTheTop: false })).toEqual({
      outcome: 'kept',
      weight: 200,
      shortWorkoutsInARow: 2,
    });
  });

  it('takes 10% off, rounded to 5 lb, on the third short workout in a row', () => {
    expect(progress({ ...bench, shortWorkoutsInARow: 2, everySetReachedTheTop: false })).toEqual({
      outcome: 'lighter',
      weight: 180,
      shortWorkoutsInARow: 0,
    });
    expect(
      progress({ ...bench, weight: 145, shortWorkoutsInARow: 2, everySetReachedTheTop: false })
        .weight,
    ).toBe(130);
  });

  it('starts the count again after a workout that reached the top', () => {
    expect(progress({ ...bench, shortWorkoutsInARow: 2, everySetReachedTheTop: true })).toEqual({
      outcome: 'up',
      weight: 205,
      shortWorkoutsInARow: 0,
    });
  });

  it('leaves the weight of a lift that does not go up on its own to the user', () => {
    const other = { ...bench, goesUpOnItsOwn: false };
    expect(progress({ ...other, everySetReachedTheTop: true })).toMatchObject({
      outcome: 'add-load',
      weight: 200,
    });
    expect(progress({ ...other, everySetReachedTheTop: false })).toMatchObject({
      outcome: 'kept',
      weight: 200,
    });
  });

  it('does nothing for an exercise with no weight yet', () => {
    expect(progress({ ...bench, weight: null, everySetReachedTheTop: true }).outcome).toBe('none');
  });
});

describe('expectedSets', () => {
  it('lists a two-sided exercise as both-side sets', () => {
    expect(expectedSets({ sets: 3, setsRight: null, oneSideAtATime: false })).toEqual([
      { setNumber: 1, side: 'both' },
      { setNumber: 2, side: 'both' },
      { setNumber: 3, side: 'both' },
    ]);
  });

  it('gives the left side its extra set alone when it has more sets', () => {
    expect(expectedSets({ sets: 3, setsRight: 2, oneSideAtATime: true })).toEqual([
      { setNumber: 1, side: 'left' },
      { setNumber: 1, side: 'right' },
      { setNumber: 2, side: 'left' },
      { setNumber: 2, side: 'right' },
      { setNumber: 3, side: 'left' },
    ]);
  });

  it('gives the right side its extra set alone, so a one-side exercise can have an extra set', () => {
    expect(expectedSets({ sets: 3, setsRight: 4, oneSideAtATime: true })).toEqual([
      { setNumber: 1, side: 'left' },
      { setNumber: 1, side: 'right' },
      { setNumber: 2, side: 'left' },
      { setNumber: 2, side: 'right' },
      { setNumber: 3, side: 'left' },
      { setNumber: 3, side: 'right' },
      { setNumber: 4, side: 'right' },
    ]);
  });
});
