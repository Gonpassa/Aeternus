import {
  isValidDate,
  mostRecentSunday,
  validateCheckInInput,
  validateHomeInput,
} from './validation';

describe('isValidDate', () => {
  it.each([
    ['2027-02-28', true],
    ['2028-02-29', true],
    ['2027-02-29', false],
    ['2027-13-01', false],
    ['27-1-1', false],
  ])('%s is %s', (value, expected) => {
    expect(isValidDate(value)).toBe(expected);
  });
});

describe('mostRecentSunday', () => {
  it.each([
    ['2027-03-14', '2027-03-14'], // a Sunday is its own week's start
    ['2027-03-17', '2027-03-14'], // Wednesday
    ['2027-03-20', '2027-03-14'], // Saturday
    ['2027-01-01', '2026-12-27'], // across the new year
  ])('%s falls in the week starting %s', (asOf, sunday) => {
    expect(mostRecentSunday(asOf)).toBe(sunday);
  });
});

describe('validateCheckInInput', () => {
  it('accepts a number alone when the goal has a measure', () => {
    expect(
      validateCheckInInput({ localDate: '2027-03-14', value: 0 }, { hasMeasure: true }),
    ).toEqual({
      valid: true,
    });
  });

  it('rejects a whitespace-only line with nothing else', () => {
    expect(
      validateCheckInInput({ localDate: '2027-03-14', note: '   ' }, { hasMeasure: true }).valid,
    ).toBe(false);
  });
});

describe('validateHomeInput', () => {
  it('allows an empty list, which takes every goal off home', () => {
    expect(validateHomeInput({ goalIds: [] })).toEqual({ valid: true });
  });
});
