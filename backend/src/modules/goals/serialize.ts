import type {
  Goal as GoalShape,
  GoalCheckIn as CheckInShape,
  GoalMilestone as MilestoneShape,
  GoalWithMilestones,
} from '@nee3/shared-types';
import type { GoalRow } from '../../db/goals';
import type { GoalCheckIn, GoalMilestone } from '../../db/schema';
import type { SanitizedGoalFields } from './sanitize';

// numeric columns come back from pg as strings, so every number the client reads is converted
// here once rather than at each use.
const toNumber = (value: string | null): number | null => (value === null ? null : Number(value));

export const serializeMilestone = (milestone: GoalMilestone): MilestoneShape => ({
  ...milestone,
  doneAt: milestone.doneAt ? milestone.doneAt.toISOString() : null,
});

export const serializeCheckIn = (checkIn: GoalCheckIn): CheckInShape => ({
  ...checkIn,
  value: toNumber(checkIn.value),
  createdAt: checkIn.createdAt.toISOString(),
});

export const serializeGoal = ({ goal, latestValue }: GoalRow): GoalShape => {
  const { measureName, measureUnit, measureKind, measureStart, measureTarget, ...rest } = goal;
  const measure =
    measureName !== null &&
    measureUnit !== null &&
    measureKind !== null &&
    measureStart !== null &&
    measureTarget !== null
      ? {
          name: measureName,
          unit: measureUnit,
          kind: measureKind,
          start: Number(measureStart),
          target: Number(measureTarget),
        }
      : null;
  return {
    ...rest,
    statusAt: rest.statusAt ? rest.statusAt.toISOString() : null,
    createdAt: rest.createdAt.toISOString(),
    updatedAt: rest.updatedAt.toISOString(),
    measure,
    // With no check-in number yet, a measure reads from where it started.
    currentValue: measure ? (toNumber(latestValue) ?? measure.start) : null,
  };
};

export const withMilestones = (
  rows: GoalRow[],
  milestones: GoalMilestone[],
): GoalWithMilestones[] =>
  rows.map((row) => ({
    ...serializeGoal(row),
    milestones: milestones.filter((m) => m.goalId === row.goal.id).map(serializeMilestone),
  }));

// The goal columns a sanitized request writes; a measure fans out to its five columns, and
// null clears all five together (the table requires all or none).
export const toGoalColumns = (fields: Partial<SanitizedGoalFields>) => {
  const { measure, ...rest } = fields;
  if (measure === undefined) return rest;
  return {
    ...rest,
    measureName: measure?.name ?? null,
    measureUnit: measure?.unit ?? null,
    measureKind: measure?.kind ?? null,
    measureStart: measure ? String(measure.start) : null,
    measureTarget: measure ? String(measure.target) : null,
  };
};
