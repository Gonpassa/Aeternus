import { describe, expect, it } from 'vitest';
import {
  blankFieldValues,
  blankGoalValues,
  blankTrackerValues,
  type GoalFormValues,
  goalSchema,
  toGoalRequest,
  yearOptions,
  SOMEDAY,
} from './GoalForm.utils.ts';

const tracker = (
  field: Partial<ReturnType<typeof blankFieldValues>> & { name: string },
): GoalFormValues['trackers'][number] => ({
  name: 'Tracker',
  fields: [{ ...blankFieldValues(), ...field }],
});

const parse = (overrides: Partial<GoalFormValues>) =>
  goalSchema.safeParse({ ...blankGoalValues(2027), title: 'Run a marathon', ...overrides });

describe('goalSchema', () => {
  it('accepts a title alone', () => {
    expect(parse({}).success).toBe(true);
  });

  it('requires a title', () => {
    expect(parse({ title: '  ' }).success).toBe(false);
  });

  it('accepts a quote and refuses one past its ceiling', () => {
    expect(parse({ quote: 'Keep showing up.' }).success).toBe(true);
    const result = parse({ quote: 'x'.repeat(501) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['quote']);
  });

  it('asks a tracker for its name and a field for its name and unit', () => {
    const result = parse({
      trackers: [{ ...blankTrackerValues(), fields: [blankFieldValues()] }],
    });
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'trackers.0.name',
      'trackers.0.fields.0.name',
      'trackers.0.fields.0.unit',
    ]);
  });

  it('asks for a start and target once a field drives progress', () => {
    const result = parse({
      trackers: [tracker({ name: 'Longest run', unit: 'km', drivesProgress: true })],
    });
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'trackers.0.fields.0.start',
      'trackers.0.fields.0.target',
    ]);
  });

  it('refuses a target equal to the start', () => {
    const result = parse({
      trackers: [
        tracker({ name: 'Longest run', unit: 'km', drivesProgress: true, start: 10, target: 10 }),
      ],
    });
    expect(result.error?.issues[0]?.message).toBe('The target must differ from the start.');
  });

  it('refuses two fields driving progress', () => {
    const driving = tracker({
      name: 'Longest run',
      unit: 'km',
      drivesProgress: true,
      start: 0,
      target: 42,
    });
    const result = parse({ trackers: [driving, driving] });
    expect(result.error?.issues[0]?.message).toBe('Only one field can drive the progress.');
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
      quote: null,
      trackers: [],
    });
  });

  it('sends a full goal with its tracker and progress field as numbers', () => {
    const values = goalSchema.parse({
      ...blankGoalValues(2027),
      title: 'Run a marathon',
      why: 'To prove I can.',
      targetDate: '2027-09-26',
      targetName: 'Race day',
      quote: 'Keep showing up.',
      trackers: [
        tracker({
          name: 'Distance',
          unit: 'km',
          drivesProgress: true,
          progressKind: 'latest',
          start: 0,
          target: 42,
        }),
      ],
    });
    expect(toGoalRequest(values)).toEqual({
      title: 'Run a marathon',
      why: 'To prove I can.',
      year: 2027,
      targetDate: '2027-09-26',
      targetName: 'Race day',
      quote: 'Keep showing up.',
      trackers: [
        {
          name: 'Tracker',
          fields: [
            {
              name: 'Distance',
              kind: 'number',
              unit: 'km',
              progress: { kind: 'latest', start: 0, target: 42 },
            },
          ],
        },
      ],
    });
  });

  it('sends a unit for a pair and none for a count or a duration', () => {
    const values = goalSchema.parse({
      ...blankGoalValues(2027),
      title: 'Handstand',
      trackers: [
        {
          name: 'Holds',
          fields: [
            { ...blankFieldValues(), name: 'Hip', kind: 'pair', unit: '°' },
            { ...blankFieldValues(), name: 'Attempts', kind: 'count', unit: 'reps' },
            { ...blankFieldValues(), name: 'Hold', kind: 'duration' },
          ],
        },
      ],
    });
    expect(toGoalRequest(values).trackers?.[0]?.fields.map((field) => field.unit)).toEqual([
      '°',
      null,
      null,
    ]);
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
