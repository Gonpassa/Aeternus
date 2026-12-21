import type { GoalMeasure, GoalMilestone, GoalWithMilestones } from '@nee3/shared-types';

export interface ProgressReading {
  // 0 to 1, for the bar.
  fraction: number;
  label: string;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

// Up to two decimals and no trailing zeros: a reading of 72.5 stays 72.5 and 16 stays 16.
const formatNumber = (value: number): string => String(Math.round(value * 100) / 100);

// The label follows the smaller part (Koo and Fishbach, 2012): what is done while that is the
// smaller share, what is left once it is the larger. Exactly halfway still reads as done.
const wording = (fraction: number, done: string, left: string): string =>
  fraction <= 0.5 ? done : left;

// Direction-agnostic, so a measure that falls (80 kg to 70 kg) reads the same as one that rises.
export const measureProgress = (measure: GoalMeasure, current: number): ProgressReading => {
  const total = Math.abs(measure.target - measure.start);
  const rawDone = (current - measure.start) / (measure.target - measure.start);
  const fraction = clamp(rawDone);
  if (fraction >= 1) {
    return { fraction, label: `Reached ${formatNumber(measure.target)} ${measure.unit}` };
  }
  const done = fraction * total;
  return {
    fraction,
    label: wording(
      fraction,
      `${formatNumber(done)} of ${formatNumber(total)} ${measure.unit}`,
      `${formatNumber(total - done)} ${measure.unit} to go`,
    ),
  };
};

export const milestoneProgress = (milestones: GoalMilestone[]): ProgressReading | null => {
  if (milestones.length === 0) return null;
  const done = milestones.filter((milestone) => milestone.doneAt !== null).length;
  const total = milestones.length;
  const fraction = done / total;
  if (done === total) return { fraction, label: 'All milestones reached' };
  const noun = total === 1 ? 'milestone' : 'milestones';
  const left = total - done;
  return {
    fraction,
    label: wording(
      fraction,
      `${done} of ${total} ${noun}`,
      `${left} ${left === 1 ? 'milestone' : 'milestones'} to go`,
    ),
  };
};

// The one reading a list card or the home band draws: the number when the goal has one, since
// it moves between milestones, and the milestones otherwise.
export const headlineProgress = (goal: GoalWithMilestones): ProgressReading | null => {
  if (goal.measure && goal.currentValue !== null) {
    return measureProgress(goal.measure, goal.currentValue);
  }
  return milestoneProgress(goal.milestones);
};

// The earliest milestone not yet reached, in the order they were added.
export const nextMilestone = (milestones: GoalMilestone[]): GoalMilestone | undefined =>
  milestones.find((milestone) => milestone.doneAt === null);
