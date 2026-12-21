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

// Koo and Fishbach (2012), the plan's research basis: "16 of 42 km" before halfway and
// "8 km to go" after it - the examples AETE-13 gave for the labels.
describe('measureProgress', () => {
  it('reads what is done before halfway', () => {
    expect(measureProgress(km, 16)).toEqual({ fraction: 16 / 42, label: '16 of 42 km' });
  });

  it('reads what is left past halfway', () => {
    expect(measureProgress(km, 34)).toEqual({ fraction: 34 / 42, label: '8 km to go' });
  });

  it('still reads done at exactly halfway', () => {
    expect(measureProgress(km, 21).label).toBe('21 of 42 km');
  });

  it('says reached, never "0 to go", once the target is met or passed', () => {
    expect(measureProgress(km, 42).label).toBe('Reached 42 km');
    expect(measureProgress(km, 50)).toEqual({ fraction: 1, label: 'Reached 42 km' });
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
    expect(measureProgress(km, -3)).toEqual({ fraction: 0, label: '0 of 42 km' });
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
    expect(milestoneProgress([milestone(1, true)])).toEqual({
      fraction: 1,
      label: 'All milestones reached',
    });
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
