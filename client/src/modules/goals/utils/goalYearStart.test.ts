import { describe, expect, it } from 'vitest';
import { yearStartYear } from './goalYearStart.ts';

// The captain's rule: a year-start window from Dec 26 to Jan 10 for setting the year's goals.
describe('yearStartYear', () => {
  it.each([
    ['2026-12-25', null],
    ['2026-12-26', 2027],
    ['2026-12-31', 2027],
    ['2027-01-01', 2027],
    ['2027-01-10', 2027],
    ['2027-01-11', null],
    ['2027-06-15', null],
  ])('on %s the year being started is %s', (today, expected) => {
    expect(yearStartYear(today)).toBe(expected);
  });
});
