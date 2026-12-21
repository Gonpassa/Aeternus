import { describe, expect, it } from 'vitest';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { groupGoals } from './groupGoals.ts';

const goal = (id: number, overrides: Partial<GoalWithMilestones>): GoalWithMilestones => ({
  id,
  userId: 1,
  title: `Goal ${id}`,
  why: null,
  year: 2027,
  targetDate: null,
  targetName: null,
  planIf: null,
  planThen: null,
  homePosition: null,
  status: 'active',
  statusNote: null,
  statusAt: null,
  measure: null,
  currentValue: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  milestones: [],
  ...overrides,
});

describe('groupGoals', () => {
  it('orders years earliest first, then Someday, then achieved and let go newest first', () => {
    const groups = groupGoals([
      goal(1, { year: 2027 }),
      goal(2, { year: null }),
      goal(3, { year: 2026 }),
      goal(4, { status: 'achieved', statusNote: 'Done', statusAt: '2026-06-01T00:00:00.000Z' }),
      goal(5, { status: 'let_go', statusNote: 'No', statusAt: '2026-09-01T00:00:00.000Z' }),
    ]);
    expect(groups.map((g) => [g.title, g.goals.map((x) => x.id)])).toEqual([
      ['2026', [3]],
      ['2027', [1]],
      ['Someday', [2]],
      ['Achieved and let go', [5, 4]],
    ]);
  });

  it('leaves out a group with nothing in it', () => {
    expect(groupGoals([goal(1, {})]).map((g) => g.title)).toEqual(['2027']);
    expect(groupGoals([])).toEqual([]);
  });
});
