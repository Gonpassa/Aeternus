import { describe, expect, it } from 'vitest';
import {
  blankGoalValues,
  goalSchema,
  toGoalRequest,
  yearOptions,
  SOMEDAY,
} from './GoalForm.utils.ts';

const parse = (overrides: Record<string, string>) =>
  goalSchema.safeParse({ ...blankGoalValues(2027), title: 'Run a marathon', ...overrides });

describe('goalSchema', () => {
  it('accepts a title alone', () => {
    expect(parse({}).success).toBe(true);
  });

  it('requires a title', () => {
    expect(parse({ title: '  ' }).success).toBe(false);
  });

  it('refuses half a plan, naming the half that is missing', () => {
    const result = parse({ planIf: 'it rains' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['planThen']);
  });

  it('asks for the rest of a number once any part of it is given', () => {
    const result = parse({ measureName: 'Longest run' });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      'measureUnit',
      'measureStart',
      'measureTarget',
    ]);
  });

  it('refuses a target equal to the start', () => {
    const result = parse({
      measureName: 'Longest run',
      measureUnit: 'km',
      measureStart: '10',
      measureTarget: '10',
    });
    expect(result.error?.issues[0]?.message).toBe('The target must differ from the start.');
  });
});

describe('toGoalRequest', () => {
  it('sends blank optionals as null and Someday as no year', () => {
    const values = goalSchema.parse({
      ...blankGoalValues(2027),
      title: 'Learn to sail',
      year: SOMEDAY,
    });
    expect(toGoalRequest(values)).toEqual({
      title: 'Learn to sail',
      why: null,
      year: null,
      targetDate: null,
      targetName: null,
      planIf: null,
      planThen: null,
      measure: null,
    });
  });

  it('sends a full goal with its number as numbers', () => {
    const values = goalSchema.parse({
      ...blankGoalValues(2027),
      title: 'Run a marathon',
      why: 'To prove I can.',
      targetDate: '2027-09-26',
      targetName: 'Race day',
      planIf: 'it rains',
      planThen: 'use the treadmill',
      measureName: 'Longest run',
      measureUnit: 'km',
      measureKind: 'latest',
      measureStart: '0',
      measureTarget: '42',
    });
    expect(toGoalRequest(values)).toEqual({
      title: 'Run a marathon',
      why: 'To prove I can.',
      year: 2027,
      targetDate: '2027-09-26',
      targetName: 'Race day',
      planIf: 'it rains',
      planThen: 'use the treadmill',
      measure: { name: 'Longest run', unit: 'km', kind: 'latest', start: 0, target: 42 },
    });
  });

  it('drops a date name when there is no date to name', () => {
    const values = goalSchema.parse({
      ...blankGoalValues(2027),
      title: 'x',
      targetName: 'Race day',
    });
    expect(toGoalRequest(values).targetName).toBeNull();
  });
});

describe('yearOptions', () => {
  it('lists this year and three more, then Someday', () => {
    expect(yearOptions(2027).map((option) => option.value)).toEqual([
      '2027',
      '2028',
      '2029',
      '2030',
      SOMEDAY,
    ]);
  });

  it('keeps an edited goal its own earlier year', () => {
    expect(yearOptions(2027, 2025).map((option) => option.value)[0]).toBe('2025');
  });
});
