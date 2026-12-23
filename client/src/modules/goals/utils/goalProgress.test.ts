import { describe, expect, it } from 'vitest';
import type { GoalMilestone, GoalProgressField } from '@nee3/shared-types';
import { fieldProgress, milestoneProgress, nextMilestone, progressName } from './goalProgress.ts';

const field = (overrides: Partial<GoalProgressField>): GoalProgressField => ({
  trackerId: 1,
  fieldId: 1,
  name: 'Longest run',
  fieldKind: 'number',
  unit: 'km',
  kind: 'latest',
  start: 0,
  target: 42,
  current: 0,
  ...overrides,
});

const km = (current: number) => field({ current });

const milestone = (id: number, done: boolean): GoalMilestone => ({
  id,
  goalId: 1,
  title: `Step ${id}`,
  position: id,
  targetDate: null,
  doneAt: done ? '2027-03-01T10:00:00.000Z' : null,
});

// The label follows the smaller part (Koo and Fishbach, 2012): "16 of 42 km" before halfway and
// "8 km to go" after it.
describe('fieldProgress', () => {
  it('reads what is done before halfway', () => {
    expect(fieldProgress(km(16))).toMatchObject({ fraction: 16 / 42, label: '16 of 42 km' });
  });

  it('reads what is left past halfway', () => {
    expect(fieldProgress(km(34))).toMatchObject({ fraction: 34 / 42, label: '8 km to go' });
  });

  it('still reads done at exactly halfway', () => {
    expect(fieldProgress(km(21)).label).toBe('21 of 42 km');
  });

  it('says reached, never "0 to go", once the target is met or passed', () => {
    expect(fieldProgress(km(42)).label).toBe('Reached 42 km');
    expect(fieldProgress(km(50))).toMatchObject({ fraction: 1, label: 'Reached 42 km' });
  });

  it('measures a falling number from its start toward its target', () => {
    const weight = (current: number) =>
      field({ name: 'Weight', unit: 'kg', start: 80, target: 70, current });
    expect(fieldProgress(weight(78)).label).toBe('2 of 10 kg');
    expect(fieldProgress(weight(72.5)).label).toBe('2.5 kg to go');
  });

  it('does not run backwards when the reading moves away from the target', () => {
    expect(fieldProgress(km(-3))).toMatchObject({ fraction: 0, label: '0 of 42 km' });
  });
});

// A duration is stored in seconds and read as a stopwatch, and a pair arrives already reduced
// to the side farther from the target (ADR 0020), so it reads like a number in its unit.
describe('fieldProgress by field kind', () => {
  it('reads a duration as minutes and seconds', () => {
    const hold = field({
      name: 'Handstand hold',
      fieldKind: 'duration',
      unit: null,
      start: 0,
      target: 120,
      current: 45,
    });
    expect(fieldProgress(hold).label).toBe('45 s of 2:00');
  });

  it('reads a pair in its unit', () => {
    const hip = field({
      name: 'Internal rotation',
      fieldKind: 'pair',
      unit: '°',
      start: 15,
      target: 40,
      current: 24,
    });
    expect(fieldProgress(hip).label).toBe('9 of 25°');
  });

  it('names a pair by the side that counts and every other kind by its field', () => {
    expect(progressName(field({ name: 'Internal rotation', fieldKind: 'pair' }))).toBe(
      'Internal rotation, lower side',
    );
    expect(
      progressName(field({ name: 'Resting pulse', fieldKind: 'pair', start: 80, target: 60 })),
    ).toBe('Resting pulse, higher side');
    expect(progressName(field({ name: 'Longest run' }))).toBe('Longest run');
  });
});

describe('milestoneProgress', () => {
  it('has nothing to say without milestones', () => {
    expect(milestoneProgress([])).toBeNull();
  });

  it('switches from "of" to "to go" past halfway, with the singular noun', () => {
    expect(
      milestoneProgress([milestone(1, true), milestone(2, false), milestone(3, false)])?.label,
    ).toBe('1 of 3 milestones');
    expect(
      milestoneProgress([milestone(1, true), milestone(2, true), milestone(3, false)])?.label,
    ).toBe('1 milestone to go');
  });

  it('says all reached when every one is ticked', () => {
    expect(milestoneProgress([milestone(1, true)])).toMatchObject({
      fraction: 1,
      label: 'All milestones reached',
    });
  });
});

// The pills mark: three books are three pills, and a 42 km goal does not draw 42 slivers.
describe('pills', () => {
  const books = (target: number, current: number) =>
    field({ name: 'Books', fieldKind: 'count', unit: null, kind: 'total', target, current });

  it('draws one pill per whole unit of a small whole-number measure', () => {
    expect(fieldProgress(books(3, 2)).pills).toEqual({ total: 3, filled: 2 });
    expect(fieldProgress(books(3, 3)).pills).toEqual({ total: 3, filled: 3 });
  });

  it('draws one pill per book for a 24-book goal', () => {
    expect(fieldProgress(books(24, 3)).pills).toEqual({ total: 24, filled: 3 });
  });

  it('draws ten equal parts when the span is large or not whole', () => {
    expect(fieldProgress(km(16)).pills).toEqual({ total: 10, filled: 3 });
    expect(fieldProgress(books(31, 16)).pills).toEqual({ total: 10, filled: 5 });
    expect(fieldProgress(books(2.5, 1.25)).pills).toEqual({ total: 10, filled: 5 });
  });

  it('draws one pill per milestone, filled as they are ticked', () => {
    expect(
      milestoneProgress([milestone(1, true), milestone(2, false), milestone(3, false)])?.pills,
    ).toEqual({ total: 3, filled: 1 });
  });
});

describe('nextMilestone', () => {
  it('is the first one not yet reached', () => {
    expect(nextMilestone([milestone(1, true), milestone(2, false), milestone(3, false)])?.id).toBe(
      2,
    );
    expect(nextMilestone([milestone(1, true)])).toBeUndefined();
  });
});
