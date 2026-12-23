import type { GoalWithMilestones } from '@nee3/shared-types';

export interface GoalGroup {
  // A year as text, "Someday", or "Achieved and let go": the heading as drawn.
  key: string;
  title: string;
  goals: GoalWithMilestones[];
}

// The Goals page's order: each year with active goals, earliest first, then Someday, then the
// goals that have ended. A goal whose year has passed stays under that year - nothing moves a
// goal into a "late" place (ADR 0019).
export const groupGoals = (goals: GoalWithMilestones[]): GoalGroup[] => {
  const active = goals.filter((goal) => goal.status === 'active');
  const ended = goals
    .filter((goal) => goal.status !== 'active')
    .sort((a, b) => (b.statusAt ?? '').localeCompare(a.statusAt ?? ''));

  const years = [
    ...new Set(active.flatMap((goal) => (goal.year === null ? [] : [goal.year]))),
  ].sort((a, b) => a - b);
  const groups: GoalGroup[] = years.map((year) => ({
    key: String(year),
    title: String(year),
    goals: active.filter((goal) => goal.year === year),
  }));

  const someday = active.filter((goal) => goal.year === null);
  if (someday.length > 0) groups.push({ key: 'someday', title: 'Someday', goals: someday });
  if (ended.length > 0) groups.push({ key: 'ended', title: 'Achieved and let go', goals: ended });
  return groups;
};
