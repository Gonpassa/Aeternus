import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import type { TrackerInput, UpdateTrackerRequest } from '@nee3/shared-types';
import { db } from './index';
import {
  goalAttachmentBytes,
  goalAttachments,
  goalCheckIns,
  goalMilestones,
  goalReadings,
  goalReadingValues,
  goalTrackerFields,
  goalTrackers,
  goals,
  Goal,
  GoalAttachment,
  GoalCheckIn,
  GoalMilestone,
  GoalReading,
  GoalReadingValue,
  GoalTracker,
  GoalTrackerField,
  NewGoal,
} from './schema';

export type NewGoalInput = Omit<
  NewGoal,
  'id' | 'createdAt' | 'updatedAt' | 'status' | 'statusNote' | 'statusAt' | 'homePosition'
>;

export interface NewMilestoneInput {
  title: string;
  targetDate: string | null;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Fields are inserted in order so their positions match the form, and a field that drives
// progress carries its start, target and kind in the same row.
const insertTrackers = async (
  tx: Tx,
  goalId: number,
  trackers: TrackerInput[],
  firstPosition: number,
): Promise<void> => {
  for (const [index, tracker] of trackers.entries()) {
    const [created] = await tx
      .insert(goalTrackers)
      .values({ goalId, name: tracker.name, position: firstPosition + index })
      .returning({ id: goalTrackers.id });
    if (!created) {
      throw new Error('Insert did not return a row');
    }
    await tx.insert(goalTrackerFields).values(
      tracker.fields.map((field, position) => ({
        trackerId: created.id,
        goalId,
        name: field.name,
        kind: field.kind,
        unit: field.unit ?? null,
        position,
        drivesProgress: field.progress != null,
        progressKind: field.progress?.kind ?? null,
        progressStart: field.progress ? String(field.progress.start) : null,
        progressTarget: field.progress ? String(field.progress.target) : null,
      })),
    );
  }
};

export const createGoal = async (
  input: NewGoalInput,
  milestones: NewMilestoneInput[],
  trackers: TrackerInput[],
): Promise<number> =>
  db.transaction(async (tx) => {
    const [created] = await tx.insert(goals).values(input).returning({ id: goals.id });
    if (!created) {
      throw new Error('Insert did not return a row');
    }
    await insertTrackers(tx, created.id, trackers, 0);
    if (milestones.length > 0) {
      await tx
        .insert(goalMilestones)
        .values(
          milestones.map((milestone, position) => ({ ...milestone, goalId: created.id, position })),
        );
    }
    return created.id;
  });

export const listGoalsByUser = async ({ userId }: { userId: number }): Promise<Goal[]> =>
  db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.year), asc(goals.createdAt), asc(goals.id));

export const findGoalById = async ({
  id,
  userId,
}: {
  id: number;
  userId: number;
}): Promise<Goal | undefined> => {
  const [row] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)));
  return row;
};

export const listMilestonesByGoals = async ({
  goalIds,
}: {
  goalIds: number[];
}): Promise<GoalMilestone[]> => {
  if (goalIds.length === 0) return [];
  return db
    .select()
    .from(goalMilestones)
    .where(inArray(goalMilestones.goalId, goalIds))
    .orderBy(asc(goalMilestones.position), asc(goalMilestones.id));
};

// Newest first, with id as the tie-break for two check-ins saved in the same instant.
export const listCheckInsByGoal = async ({ goalId }: { goalId: number }): Promise<GoalCheckIn[]> =>
  db
    .select()
    .from(goalCheckIns)
    .where(eq(goalCheckIns.goalId, goalId))
    .orderBy(desc(goalCheckIns.createdAt), desc(goalCheckIns.id));

export const updateGoal = async ({
  id,
  userId,
  values,
  trackers,
}: {
  id: number;
  userId: number;
  values: Partial<NewGoalInput>;
  trackers: TrackerInput[];
}): Promise<boolean> =>
  db.transaction(async (tx) => {
    const updated = await tx
      .update(goals)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .returning({ id: goals.id });
    if (updated.length === 0) return false;
    if (trackers.length > 0) {
      const [last] = await tx
        .select({ position: goalTrackers.position })
        .from(goalTrackers)
        .where(eq(goalTrackers.goalId, id))
        .orderBy(desc(goalTrackers.position))
        .limit(1);
      await insertTrackers(tx, id, trackers, last ? last.position + 1 : 0);
    }
    return true;
  });

export const deleteGoal = async ({
  id,
  userId,
}: {
  id: number;
  userId: number;
}): Promise<boolean> => {
  const deleted = await db
    .delete(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .returning({ id: goals.id });
  return deleted.length > 0;
};

// Closing a goal takes it off home in the same statement, since only an active goal may be
// pinned (a CHECK on goals) and its slot is free for another.
export const closeGoal = async ({
  id,
  userId,
  status,
  note,
}: {
  id: number;
  userId: number;
  status: 'achieved' | 'let_go';
  note: string;
}): Promise<boolean> => {
  const now = new Date();
  const closed = await db
    .update(goals)
    .set({ status, statusNote: note, statusAt: now, homePosition: null, updatedAt: now })
    .where(and(eq(goals.id, id), eq(goals.userId, userId), eq(goals.status, 'active')))
    .returning({ id: goals.id });
  return closed.length > 0;
};

// Positions are unique per user, so goals are cleared off home before the new order is
// written; assigning 1..n directly would trip the index mid-swap.
export const setHomeGoals = async ({
  userId,
  goalIds,
}: {
  userId: number;
  goalIds: number[];
}): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx
      .update(goals)
      .set({ homePosition: null })
      .where(and(eq(goals.userId, userId), isNotNull(goals.homePosition)));
    for (const [index, goalId] of goalIds.entries()) {
      await tx
        .update(goals)
        .set({ homePosition: index + 1, updatedAt: new Date() })
        .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));
    }
  });
};

// Only the active goals among `ids` that belong to the user, so the controller can compare the
// count against what it was asked to pin.
export const findActiveGoalIds = async ({
  userId,
  ids,
}: {
  userId: number;
  ids: number[];
}): Promise<number[]> => {
  if (ids.length === 0) return [];
  const rows = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.userId, userId), eq(goals.status, 'active'), inArray(goals.id, ids)));
  return rows.map((row) => row.id);
};

export const listHomeGoals = async ({ userId }: { userId: number }): Promise<Goal[]> =>
  db
    .select()
    .from(goals)
    .where(and(eq(goals.userId, userId), isNotNull(goals.homePosition)))
    .orderBy(asc(goals.homePosition));

export const userHasAnyGoals = async ({ userId }: { userId: number }): Promise<boolean> => {
  const [row] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(eq(goals.userId, userId))
    .limit(1);
  return row !== undefined;
};

// Active goals with no check-in on or after `since`: the Sunday rule. A goal checked in this
// week drops out and returns on the next Sunday, so nothing piles up. Oldest first, so the
// Sunday check-in walks them in the order they were set.
export const listGoalIdsOpenForCheckIn = async ({
  userId,
  since,
}: {
  userId: number;
  since: string;
}): Promise<number[]> => {
  const rows = await db
    .select({ id: goals.id })
    .from(goals)
    .where(
      and(
        eq(goals.userId, userId),
        eq(goals.status, 'active'),
        sql`not exists (
          select 1 from ${goalCheckIns} c
          where c.goal_id = "goals"."id" and c.local_date >= ${since}
        )`,
      ),
    )
    .orderBy(goals.id);
  return rows.map((row) => row.id);
};

// A check-in's number is a reading, so both rows are written together or not at all.
export const createCheckIn = async (input: {
  goalId: number;
  localDate: string;
  note: string | null;
  direction: GoalCheckIn['direction'];
  reading: { trackerId: number; fieldId: number; value: number; right: number | null } | null;
}): Promise<GoalCheckIn> =>
  db.transaction(async (tx) => {
    const { reading, ...checkIn } = input;
    const [created] = await tx.insert(goalCheckIns).values(checkIn).returning();
    if (!created) {
      throw new Error('Insert did not return a row');
    }
    if (reading) {
      await insertReading(tx, reading.trackerId, input.localDate, [
        { fieldId: reading.fieldId, value: reading.value, right: reading.right },
      ]);
    }
    return created;
  });

// Milestones carry no user id, so ownership is read through the goal.
export const findMilestoneOwnedByUser = async ({
  goalId,
  milestoneId,
  userId,
}: {
  goalId: number;
  milestoneId: number;
  userId: number;
}): Promise<GoalMilestone | undefined> => {
  const [row] = await db
    .select({ milestone: goalMilestones })
    .from(goalMilestones)
    .innerJoin(goals, eq(goals.id, goalMilestones.goalId))
    .where(
      and(
        eq(goalMilestones.id, milestoneId),
        eq(goalMilestones.goalId, goalId),
        eq(goals.userId, userId),
      ),
    );
  return row?.milestone;
};

export const createMilestone = async (input: {
  goalId: number;
  title: string;
  targetDate: string | null;
}): Promise<GoalMilestone> => {
  const [last] = await db
    .select({ position: goalMilestones.position })
    .from(goalMilestones)
    .where(eq(goalMilestones.goalId, input.goalId))
    .orderBy(desc(goalMilestones.position))
    .limit(1);
  const [created] = await db
    .insert(goalMilestones)
    .values({ ...input, position: last ? last.position + 1 : 0 })
    .returning();
  if (!created) {
    throw new Error('Insert did not return a row');
  }
  return created;
};

export const updateMilestone = async ({
  id,
  values,
}: {
  id: number;
  values: Partial<Pick<GoalMilestone, 'title' | 'targetDate' | 'doneAt'>>;
}): Promise<GoalMilestone | undefined> => {
  const [updated] = await db
    .update(goalMilestones)
    .set(values)
    .where(eq(goalMilestones.id, id))
    .returning();
  return updated;
};

export const deleteMilestone = async ({ id }: { id: number }): Promise<void> => {
  await db.delete(goalMilestones).where(eq(goalMilestones.id, id));
};

export interface TrackerRows {
  trackers: GoalTracker[];
  fields: GoalTrackerField[];
  readings: GoalReading[];
  values: GoalReadingValue[];
}

// A goal's trackers with everything they hold. Readings come newest first by their own day,
// with id as the tie-break for two saved on the same day.
export const listTrackersByGoal = async ({ goalId }: { goalId: number }): Promise<TrackerRows> => {
  const trackers = await db
    .select()
    .from(goalTrackers)
    .where(eq(goalTrackers.goalId, goalId))
    .orderBy(asc(goalTrackers.position), asc(goalTrackers.id));
  const trackerIds = trackers.map((tracker) => tracker.id);
  if (trackerIds.length === 0) return { trackers, fields: [], readings: [], values: [] };
  const [fields, readings] = await Promise.all([
    db
      .select()
      .from(goalTrackerFields)
      .where(inArray(goalTrackerFields.trackerId, trackerIds))
      .orderBy(asc(goalTrackerFields.position), asc(goalTrackerFields.id)),
    db
      .select()
      .from(goalReadings)
      .where(inArray(goalReadings.trackerId, trackerIds))
      .orderBy(desc(goalReadings.localDate), desc(goalReadings.id)),
  ]);
  const values =
    readings.length === 0
      ? []
      : await db
          .select()
          .from(goalReadingValues)
          .where(
            inArray(
              goalReadingValues.readingId,
              readings.map((reading) => reading.id),
            ),
          );
  return { trackers, fields, readings, values };
};

export interface ProgressRow {
  field: GoalTrackerField;
  // The field's latest reading; null while it has none, when the serializer supplies the start.
  latest: { value: string; rightValue: string | null } | null;
}

// The progress field of each goal among `goalIds` with its latest reading. The latest is by
// the reading's own day, then id, and only counts a reading that carries this field.
export const listProgressByGoals = async ({
  goalIds,
}: {
  goalIds: number[];
}): Promise<Map<number, ProgressRow>> => {
  const out = new Map<number, ProgressRow>();
  if (goalIds.length === 0) return out;
  const fields = await db
    .select()
    .from(goalTrackerFields)
    .where(
      and(inArray(goalTrackerFields.goalId, goalIds), eq(goalTrackerFields.drivesProgress, true)),
    );
  if (fields.length === 0) return out;
  const latest = await db
    .selectDistinctOn([goalReadingValues.fieldId], {
      fieldId: goalReadingValues.fieldId,
      value: goalReadingValues.value,
      rightValue: goalReadingValues.rightValue,
    })
    .from(goalReadingValues)
    .innerJoin(goalReadings, eq(goalReadings.id, goalReadingValues.readingId))
    .where(
      inArray(
        goalReadingValues.fieldId,
        fields.map((field) => field.id),
      ),
    )
    .orderBy(goalReadingValues.fieldId, desc(goalReadings.localDate), desc(goalReadings.id));
  const byField = new Map(latest.map((row) => [row.fieldId, row]));
  for (const field of fields) {
    const row = byField.get(field.id);
    out.set(field.goalId, {
      field,
      latest: row ? { value: row.value, rightValue: row.rightValue } : null,
    });
  }
  return out;
};

export const findTrackerOwnedByUser = async ({
  goalId,
  trackerId,
  userId,
}: {
  goalId: number;
  trackerId: number;
  userId: number;
}): Promise<GoalTracker | undefined> => {
  const [row] = await db
    .select({ tracker: goalTrackers })
    .from(goalTrackers)
    .innerJoin(goals, eq(goals.id, goalTrackers.goalId))
    .where(
      and(
        eq(goalTrackers.id, trackerId),
        eq(goalTrackers.goalId, goalId),
        eq(goals.userId, userId),
      ),
    );
  return row?.tracker;
};

export const listFieldsByTracker = async ({
  trackerId,
}: {
  trackerId: number;
}): Promise<GoalTrackerField[]> =>
  db.select().from(goalTrackerFields).where(eq(goalTrackerFields.trackerId, trackerId));

// Kinds and the progress driver stay as stored; the request has been validated against them.
export const updateTracker = async ({
  id,
  input,
}: {
  id: number;
  input: UpdateTrackerRequest;
}): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx.update(goalTrackers).set({ name: input.name }).where(eq(goalTrackers.id, id));
    for (const field of input.fields) {
      await tx
        .update(goalTrackerFields)
        .set({
          name: field.name,
          unit: field.unit ?? null,
          ...(field.progress && {
            progressKind: field.progress.kind,
            progressStart: String(field.progress.start),
            progressTarget: String(field.progress.target),
          }),
        })
        .where(and(eq(goalTrackerFields.id, field.id), eq(goalTrackerFields.trackerId, id)));
    }
  });
};

export const deleteTracker = async ({ id }: { id: number }): Promise<void> => {
  await db.delete(goalTrackers).where(eq(goalTrackers.id, id));
};

const insertReading = async (
  tx: Tx,
  trackerId: number,
  localDate: string,
  values: { fieldId: number; value: number; right: number | null }[],
): Promise<number> => {
  const [reading] = await tx
    .insert(goalReadings)
    .values({ trackerId, localDate })
    .returning({ id: goalReadings.id });
  if (!reading) {
    throw new Error('Insert did not return a row');
  }
  await tx.insert(goalReadingValues).values(
    values.map((entry) => ({
      readingId: reading.id,
      fieldId: entry.fieldId,
      value: String(entry.value),
      rightValue: entry.right === null ? null : String(entry.right),
    })),
  );
  return reading.id;
};

export const createReading = async (input: {
  trackerId: number;
  localDate: string;
  values: { fieldId: number; value: number; right: number | null }[];
}): Promise<number> =>
  db.transaction((tx) => insertReading(tx, input.trackerId, input.localDate, input.values));

export const findReadingInTracker = async ({
  trackerId,
  readingId,
}: {
  trackerId: number;
  readingId: number;
}): Promise<GoalReading | undefined> => {
  const [row] = await db
    .select()
    .from(goalReadings)
    .where(and(eq(goalReadings.id, readingId), eq(goalReadings.trackerId, trackerId)));
  return row;
};

export const deleteReading = async ({ id }: { id: number }): Promise<void> => {
  await db.delete(goalReadings).where(eq(goalReadings.id, id));
};

// The goal's progress field, which a check-in's number is saved against.
export const findProgressFieldByGoal = async ({
  goalId,
}: {
  goalId: number;
}): Promise<GoalTrackerField | undefined> => {
  const [field] = await db
    .select()
    .from(goalTrackerFields)
    .where(and(eq(goalTrackerFields.goalId, goalId), eq(goalTrackerFields.drivesProgress, true)));
  return field;
};

// Attachments carry no user id, so ownership is read through the goal. The bytes live in their
// own table and are read only by `findFileBytes`.
export const listAttachmentsByGoal = async ({
  goalId,
}: {
  goalId: number;
}): Promise<GoalAttachment[]> =>
  db
    .select()
    .from(goalAttachments)
    .where(eq(goalAttachments.goalId, goalId))
    .orderBy(asc(goalAttachments.createdAt), asc(goalAttachments.id));

export const findAttachmentOwnedByUser = async ({
  goalId,
  attachmentId,
  userId,
}: {
  goalId: number;
  attachmentId: number;
  userId: number;
}): Promise<GoalAttachment | undefined> => {
  const [row] = await db
    .select({ attachment: goalAttachments })
    .from(goalAttachments)
    .innerJoin(goals, eq(goals.id, goalAttachments.goalId))
    .where(
      and(
        eq(goalAttachments.id, attachmentId),
        eq(goalAttachments.goalId, goalId),
        eq(goals.userId, userId),
      ),
    );
  return row?.attachment;
};

export const createLinkAttachment = async (input: {
  goalId: number;
  title: string;
  localDate: string | null;
  url: string;
}): Promise<GoalAttachment> => {
  const [created] = await db
    .insert(goalAttachments)
    .values({ ...input, kind: 'link' })
    .returning();
  if (!created) {
    throw new Error('Insert did not return a row');
  }
  return created;
};

export const createFileAttachment = async (input: {
  goalId: number;
  title: string;
  localDate: string | null;
  fileName: string;
  contentType: string;
  data: Buffer;
}): Promise<GoalAttachment> =>
  db.transaction(async (tx) => {
    const { data, ...meta } = input;
    const [created] = await tx
      .insert(goalAttachments)
      .values({ ...meta, kind: 'file', size: data.length })
      .returning();
    if (!created) {
      throw new Error('Insert did not return a row');
    }
    await tx.insert(goalAttachmentBytes).values({ attachmentId: created.id, data });
    return created;
  });

export const findFileBytes = async ({
  attachmentId,
}: {
  attachmentId: number;
}): Promise<Buffer | undefined> => {
  const [row] = await db
    .select({ data: goalAttachmentBytes.data })
    .from(goalAttachmentBytes)
    .where(eq(goalAttachmentBytes.attachmentId, attachmentId));
  return row?.data;
};

export const deleteAttachment = async ({ id }: { id: number }): Promise<void> => {
  await db.delete(goalAttachments).where(eq(goalAttachments.id, id));
};
