import type { GoalMeasure, GoalMilestone, GoalWithMilestones } from '@nee3/shared-types';

export interface ProgressReading {
  // 0 to 1.
  fraction: number;
  label: string;
  // The pills the mark draws: one per step, so three books are three pills.
  pills: { total: number; filled: number };
}

const MAX_PILLS = 20;
const FALLBACK_PILLS = 10;

// One pill per whole unit while the span is a small whole number; otherwise ten equal parts, so
// a 42 km goal does not draw 42 slivers.
const measurePills = (span: number, fraction: number): ProgressReading['pills'] => {
  const whole = Number.isInteger(span) && span <= MAX_PILLS;
  const total = whole ? span : FALLBACK_PILLS;
  return { total, filled: Math.min(total, Math.floor(fraction * total + 1e-9)) };
};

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
    return {
      fraction,
      label: `Reached ${formatNumber(measure.target)} ${measure.unit}`,
      pills: measurePills(total, 1),
    };
  }
  const done = fraction * total;
  return {
    fraction,
    pills: measurePills(total, fraction),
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
  const pills = { total, filled: done };
  if (done === total) return { fraction, label: 'All milestones reached', pills };
  const noun = total === 1 ? 'milestone' : 'milestones';
  const left = total - done;
  return {
    fraction,
    pills,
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
