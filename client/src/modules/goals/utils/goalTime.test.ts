import { describe, expect, it } from 'vitest';
import { goalTimeLabel } from './goalTime.ts';

const base = { status: 'active' as const, year: 2027, targetDate: null, targetName: null };

// ADR 0019: a countdown ("196 days to race day"), and nothing that
// reads as lateness once the date passes.
describe('goalTimeLabel', () => {
  it('counts down to the target date in the date own name', () => {
    expect(
      goalTimeLabel({ ...base, targetDate: '2027-09-26', targetName: 'Race day' }, '2027-03-14'),
    ).toBe('196 days to race day');
  });

  it('keeps the capitals inside a name, so a place stays a place', () => {
    expect(
      goalTimeLabel(
        { ...base, targetDate: '2027-10-15', targetName: 'A week in Rome' },
        '2027-10-01',
      ),
    ).toBe('14 days to a week in Rome');
  });

  it('keeps an acronym as typed instead of lowering its first letter', () => {
    expect(
      goalTimeLabel(
        { ...base, targetDate: '2027-11-07', targetName: 'NYC Marathon' },
        '2027-10-01',
      ),
    ).toBe('37 days to NYC Marathon');
  });

  it('counts down without a name, and in the singular for one day', () => {
    expect(goalTimeLabel({ ...base, targetDate: '2027-03-20' }, '2027-03-14')).toBe('6 days to go');
    expect(goalTimeLabel({ ...base, targetDate: '2027-03-15' }, '2027-03-14')).toBe('1 day to go');
  });

  it('says today is the day on the day', () => {
    expect(
      goalTimeLabel({ ...base, targetDate: '2027-03-14', targetName: 'Race day' }, '2027-03-14'),
    ).toBe('Today is race day');
  });

  it('shows a passed date as the plain date, with no negative count and no lateness word', () => {
    expect(goalTimeLabel({ ...base, targetDate: '2027-03-01' }, '2027-03-14')).toBe('Mar 1, 2027');
  });

  it('counts the days left in the goal year when there is no target date', () => {
    expect(goalTimeLabel(base, '2027-03-14')).toBe('292 days left in 2027');
  });

  it('has nothing to count for Someday, another year or a goal that has ended', () => {
    expect(goalTimeLabel({ ...base, year: null }, '2027-03-14')).toBeNull();
    expect(goalTimeLabel({ ...base, year: 2028 }, '2027-03-14')).toBeNull();
    expect(goalTimeLabel({ ...base, year: 2026 }, '2027-03-14')).toBeNull();
    expect(
      goalTimeLabel({ ...base, status: 'achieved', targetDate: '2027-09-26' }, '2027-03-14'),
    ).toBeNull();
  });
});
