import type {
  Goal as GoalShape,
  GoalCheckIn as CheckInShape,
  GoalMilestone as MilestoneShape,
  GoalAttachment as AttachmentShape,
  GoalFileType,
  GoalProgressField,
  GoalWithMilestones,
  Tracker,
  TrackerField,
  TrackerReading,
} from '@nee3/shared-types';
import type { ProgressRow, TrackerRows } from '../../db/goals';
import type {
  Goal,
  GoalAttachment,
  GoalCheckIn,
  GoalMilestone,
  GoalTrackerField,
} from '../../db/schema';

// numeric columns come back from pg as strings, so every number the client reads is converted
// here once rather than at each use.
const toNumber = (value: string | null): number | null => (value === null ? null : Number(value));

export const serializeMilestone = (milestone: GoalMilestone): MilestoneShape => ({
  ...milestone,
  doneAt: milestone.doneAt ? milestone.doneAt.toISOString() : null,
});

export const serializeAttachment = (attachment: GoalAttachment): AttachmentShape => ({
  id: attachment.id,
  goalId: attachment.goalId,
  kind: attachment.kind,
  title: attachment.title,
  localDate: attachment.localDate,
  url: attachment.url,
  fileName: attachment.fileName,
  contentType: attachment.contentType as GoalFileType | null,
  size: attachment.size,
  createdAt: attachment.createdAt.toISOString(),
});

export const serializeCheckIn = (checkIn: GoalCheckIn): CheckInShape => ({
  ...checkIn,
  createdAt: checkIn.createdAt.toISOString(),
});

// A pair is read against the side farther from the target, so a goal of reaching 40 degrees on
// both hips is not met by one hip alone (ADR 0020).
const currentOf = ({ field, latest }: ProgressRow): number => {
  const start = Number(field.progressStart);
  if (!latest) return start;
  const value = Number(latest.value);
  if (field.kind !== 'pair' || latest.rightValue === null) return value;
  const right = Number(latest.rightValue);
  return Number(field.progressTarget) >= start ? Math.min(value, right) : Math.max(value, right);
};

export const serializeProgress = (row: ProgressRow): GoalProgressField => ({
  trackerId: row.field.trackerId,
  fieldId: row.field.id,
  name: row.field.name,
  fieldKind: row.field.kind,
  unit: row.field.unit,
  kind: row.field.progressKind as GoalProgressField['kind'],
  start: Number(row.field.progressStart),
  target: Number(row.field.progressTarget),
  current: currentOf(row),
});

export const serializeGoal = (goal: Goal, progress: ProgressRow | undefined): GoalShape => ({
  ...goal,
  statusAt: goal.statusAt ? goal.statusAt.toISOString() : null,
  createdAt: goal.createdAt.toISOString(),
  updatedAt: goal.updatedAt.toISOString(),
  progress: progress ? serializeProgress(progress) : null,
});

export const withMilestones = (
  goals: Goal[],
  milestones: GoalMilestone[],
  progress: Map<number, ProgressRow>,
): GoalWithMilestones[] =>
  goals.map((goal) => ({
    ...serializeGoal(goal, progress.get(goal.id)),
    milestones: milestones.filter((m) => m.goalId === goal.id).map(serializeMilestone),
  }));

const serializeField = (field: GoalTrackerField): TrackerField => ({
  id: field.id,
  trackerId: field.trackerId,
  name: field.name,
  kind: field.kind,
  unit: field.unit,
  position: field.position,
  progress:
    field.drivesProgress && field.progressKind
      ? {
          kind: field.progressKind,
          start: Number(field.progressStart),
          target: Number(field.progressTarget),
        }
      : null,
});

export const serializeTrackers = ({ trackers, fields, readings, values }: TrackerRows): Tracker[] =>
  trackers.map((tracker) => ({
    id: tracker.id,
    goalId: tracker.goalId,
    name: tracker.name,
    position: tracker.position,
    fields: fields.filter((field) => field.trackerId === tracker.id).map(serializeField),
    readings: readings
      .filter((reading) => reading.trackerId === tracker.id)
      .map((reading): TrackerReading => ({
        id: reading.id,
        trackerId: reading.trackerId,
        localDate: reading.localDate,
        createdAt: reading.createdAt.toISOString(),
        values: values
          .filter((value) => value.readingId === reading.id)
          .map((value) => ({
            fieldId: value.fieldId,
            value: Number(value.value),
            right: toNumber(value.rightValue),
          })),
      })),
  }));
