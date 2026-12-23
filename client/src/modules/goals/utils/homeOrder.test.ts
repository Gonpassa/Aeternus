import { describe, expect, it } from 'vitest';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { homeGoalIds, homeIsFull, moveHome, withHome, withoutHome } from './homeOrder.ts';

const goal = (id: number, homePosition: number | null) =>
  ({ id, homePosition }) as unknown as GoalWithMilestones;

// The brief: a Show on home control that puts a goal on home and orders home goals.
describe('home order', () => {
  it('lists only the goals on home, by their position', () => {
    expect(homeGoalIds([goal(1, null), goal(2, 2), goal(3, 1)])).toEqual([3, 2]);
  });

  it('is full at three goals', () => {
    expect(homeIsFull([1, 2])).toBe(false);
    expect(homeIsFull([1, 2, 3])).toBe(true);
  });

  it('adds a goal last and takes one off', () => {
    expect(withHome([4, 5], 6)).toEqual([4, 5, 6]);
    expect(withHome([4, 5], 5)).toEqual([4, 5]);
    expect(withoutHome([4, 5, 6], 5)).toEqual([4, 6]);
  });

  it('moves a goal one place and stops at the ends', () => {
    expect(moveHome([4, 5, 6], 6, -1)).toEqual([4, 6, 5]);
    expect(moveHome([4, 5, 6], 4, 1)).toEqual([5, 4, 6]);
    expect(moveHome([4, 5, 6], 4, -1)).toEqual([4, 5, 6]);
    expect(moveHome([4, 5, 6], 6, 1)).toEqual([4, 5, 6]);
  });
});
