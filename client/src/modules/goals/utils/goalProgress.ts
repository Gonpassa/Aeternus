import type { GoalMilestone, GoalProgressField, GoalWithMilestones } from '@nee3/shared-types';
import {
  formatDuration,
  formatNumber,
  formatTrackerValue,
} from '../../../atoms/TrackerValue/TrackerValue.utils.ts';

export interface ProgressReading {
  // 0 to 1.
  fraction: number;
  label: string;
  // The pills the mark draws: one per step, so three books are three pills.
  pills: { total: number; filled: number };
}

const MAX_PILLS = 30;
const FALLBACK_PILLS = 10;

// One pill per whole unit while the span is a small whole number; otherwise ten equal parts, so
// a 42 km goal does not draw 42 slivers.
const measurePills = (span: number, fraction: number): ProgressReading['pills'] => {
  const whole = Number.isInteger(span) && span <= MAX_PILLS;
  const total = whole ? span : FALLBACK_PILLS;
  return { total, filled: Math.min(total, Math.floor(fraction * total + 1e-9)) };
};

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

// The label follows the smaller part (Koo and Fishbach, 2012): what is done while that is the
// smaller share, what is left once it is the larger. Exactly halfway still reads as done.
const wording = (fraction: number, done: string, left: string): string =>
  fraction <= 0.5 ? done : left;

// Direction-agnostic, so a field that falls (80 kg to 70 kg) reads the same as one that rises.
// A pair has been reduced to one number by the server, so it reads as a plain number here.
export const fieldProgress = (field: GoalProgressField): ProgressReading => {
  const { start, target, current } = field;
  const kind = field.fieldKind === 'pair' ? 'number' : field.fieldKind;
  const amount = (value: number): string => formatTrackerValue(kind, field.unit, value);
  const bare = (value: number): string =>
    kind === 'duration' ? formatDuration(value) : formatNumber(value);
  const total = Math.abs(target - start);
  const fraction = clamp((current - start) / (target - start));
  if (fraction >= 1) {
    return { fraction, label: `Reached ${amount(target)}`, pills: measurePills(total, 1) };
  }
  const done = fraction * total;
  return {
    fraction,
    pills: measurePills(total, fraction),
    label: wording(fraction, `${bare(done)} of ${amount(total)}`, `${amount(total - done)} to go`),
  };
};

// A pair is read against the side farther from the target (ADR 0020): the lower side while the
// target is above the start, the higher side while it is below.
export const progressName = (field: GoalProgressField): string => {
  if (field.fieldKind !== 'pair') return field.name;
  return `${field.name}, ${field.target > field.start ? 'lower' : 'higher'} side`;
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

// The one reading a list card or the home band draws: the progress field when the goal has one,
// since it moves between milestones, and the milestones otherwise.
export const headlineProgress = (goal: GoalWithMilestones): ProgressReading | null => {
  if (goal.progress) return fieldProgress(goal.progress);
  return milestoneProgress(goal.milestones);
};

// The earliest milestone not yet reached, in the order they were added.
export const nextMilestone = (milestones: GoalMilestone[]): GoalMilestone | undefined =>
  milestones.find((milestone) => milestone.doneAt === null);
