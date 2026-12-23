import { GOAL_HOME_LIMIT, type GoalWithMilestones } from '@nee3/shared-types';

// The goals On home, in the order the user set.
export const homeGoalIds = (goals: GoalWithMilestones[]): number[] =>
  goals
    .filter((goal) => goal.homePosition !== null)
    .sort((a, b) => (a.homePosition ?? 0) - (b.homePosition ?? 0))
    .map((goal) => goal.id);

export const homeIsFull = (ids: number[]): boolean => ids.length >= GOAL_HOME_LIMIT;

// A goal added goes last, so it never displaces one already chosen.
export const withHome = (ids: number[], id: number): number[] =>
  ids.includes(id) ? ids : [...ids, id];

export const withoutHome = (ids: number[], id: number): number[] =>
  ids.filter((existing) => existing !== id);

export const moveHome = (ids: number[], id: number, by: -1 | 1): number[] => {
  const from = ids.indexOf(id);
  const to = from + by;
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
};
