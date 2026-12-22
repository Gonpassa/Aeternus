import { describe, expect, it } from 'vitest';
import type { GoalMeasure, GoalMilestone } from '@nee3/shared-types';
import { measureProgress, milestoneProgress, nextMilestone } from './goalProgress.ts';

const km: GoalMeasure = { name: 'Longest run', unit: 'km', kind: 'latest', start: 0, target: 42 };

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
describe('measureProgress', () => {
  it('reads what is done before halfway', () => {
    expect(measureProgress(km, 16)).toMatchObject({ fraction: 16 / 42, label: '16 of 42 km' });
  });

  it('reads what is left past halfway', () => {
    expect(measureProgress(km, 34)).toMatchObject({ fraction: 34 / 42, label: '8 km to go' });
  });

  it('still reads done at exactly halfway', () => {
    expect(measureProgress(km, 21).label).toBe('21 of 42 km');
  });

  it('says reached, never "0 to go", once the target is met or passed', () => {
    expect(measureProgress(km, 42).label).toBe('Reached 42 km');
    expect(measureProgress(km, 50)).toMatchObject({ fraction: 1, label: 'Reached 42 km' });
  });

  it('measures a falling number from its start toward its target', () => {
    const weight: GoalMeasure = {
      name: 'Weight',
      unit: 'kg',
      kind: 'latest',
      start: 80,
      target: 70,
    };
    expect(measureProgress(weight, 78).label).toBe('2 of 10 kg');
    expect(measureProgress(weight, 72.5).label).toBe('2.5 kg to go');
  });

  it('does not run backwards when the reading moves away from the target', () => {
    expect(measureProgress(km, -3)).toMatchObject({ fraction: 0, label: '0 of 42 km' });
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
  const books: GoalMeasure = { name: 'Books', unit: 'books', kind: 'total', start: 0, target: 3 };

  it('draws one pill per whole unit of a small whole-number measure', () => {
    expect(measureProgress(books, 2).pills).toEqual({ total: 3, filled: 2 });
    expect(measureProgress(books, 3).pills).toEqual({ total: 3, filled: 3 });
  });

  it('draws one pill per book for a 24-book goal', () => {
    const many: GoalMeasure = { ...books, target: 24 };
    expect(measureProgress(many, 3).pills).toEqual({ total: 24, filled: 3 });
  });

  it('draws ten equal parts when the span is large or not whole', () => {
    expect(measureProgress(km, 16).pills).toEqual({ total: 10, filled: 3 });
    const past: GoalMeasure = { ...books, target: 31 };
    expect(measureProgress(past, 16).pills).toEqual({ total: 10, filled: 5 });
    const half: GoalMeasure = { ...books, target: 2.5 };
    expect(measureProgress(half, 1.25).pills).toEqual({ total: 10, filled: 5 });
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
