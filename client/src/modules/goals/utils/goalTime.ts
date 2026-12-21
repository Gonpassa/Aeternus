import type { Goal } from '@nee3/shared-types';
import { daysBetween, formatDate } from './localDate.ts';

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

// How time shows on a goal (ADR 0019): a countdown, and only a countdown. A date that has gone
// by reads as the plain date it was - never "overdue", never a negative number - so the only
// thing time ever says is how much is left, and nothing here is a verdict.
export const goalTimeLabel = (
  goal: Pick<Goal, 'status' | 'year' | 'targetDate' | 'targetName'>,
  today: string,
): string | null => {
  if (goal.status !== 'active') return null;
  if (goal.targetDate) {
    const days = daysBetween(today, goal.targetDate);
    // Only the first letter is lowered, so a name with a place in it stays "a week in Rome".
    const name =
      goal.targetName && goal.targetName.charAt(0).toLowerCase() + goal.targetName.slice(1);
    if (days > 0) return `${plural(days, 'day')} to ${name ?? 'go'}`;
    if (days === 0) return name ? `Today is ${name}` : 'Today is the day';
    return formatDate(goal.targetDate);
  }
  const thisYear = Number(today.slice(0, 4));
  if (goal.year === thisYear) {
    const days = daysBetween(today, `${thisYear}-12-31`);
    return `${plural(days, 'day')} left in ${thisYear}`;
  }
  return null;
};
