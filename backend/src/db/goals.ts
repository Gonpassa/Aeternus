import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { db } from './index';
import {
  goalCheckIns,
  goalMilestones,
  goals,
  Goal,
  GoalCheckIn,
  GoalMilestone,
  NewGoal,
} from './schema';

// `goals.id` is written out because drizzle renders a bare column in a single-table query, and
// inside these subqueries a bare `id` would resolve to the check-in's own.
// The value of the latest check-in that carried one. Not stored on the goal: the check-ins are
// the record, and a stored copy would be a second answer to the same question (ADR 0011).
const latestValue = sql<string | null>`(
  select c.value
  from ${goalCheckIns} c
  where c.goal_id = "goals"."id" and c.value is not null
  order by c.created_at desc, c.id desc
  limit 1
)`;

export interface GoalRow {
  goal: Goal;
  latestValue: string | null;
}

const goalColumns = { goal: goals, latestValue };

export type NewGoalInput = Omit<
  NewGoal,
  'id' | 'createdAt' | 'updatedAt' | 'status' | 'statusNote' | 'statusAt' | 'homePosition'
>;

export interface NewMilestoneInput {
  title: string;
  targetDate: string | null;
}

export const createGoal = async (
  input: NewGoalInput,
  milestones: NewMilestoneInput[],
): Promise<number> =>
  db.transaction(async (tx) => {
    const [created] = await tx.insert(goals).values(input).returning({ id: goals.id });
    if (!created) {
      throw new Error('Insert did not return a row');
    }
    if (milestones.length > 0) {
      await tx
        .insert(goalMilestones)
        .values(
          milestones.map((milestone, position) => ({ ...milestone, goalId: created.id, position })),
        );
    }
    return created.id;
  });

export const listGoalsByUser = async ({ userId }: { userId: number }): Promise<GoalRow[]> =>
  db
    .select(goalColumns)
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.year), asc(goals.createdAt), asc(goals.id));

export const findGoalById = async ({
  id,
  userId,
}: {
  id: number;
  userId: number;
}): Promise<GoalRow | undefined> => {
  const [row] = await db
    .select(goalColumns)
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
}: {
  id: number;
  userId: number;
  values: Partial<NewGoalInput>;
}): Promise<boolean> => {
  const updated = await db
    .update(goals)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .returning({ id: goals.id });
  return updated.length > 0;
};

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

export const listHomeGoals = async ({ userId }: { userId: number }): Promise<GoalRow[]> =>
  db
    .select(goalColumns)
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

export const createCheckIn = async (input: {
  goalId: number;
  localDate: string;
  note: string | null;
  value: string | null;
  direction: GoalCheckIn['direction'];
}): Promise<GoalCheckIn> => {
  const [created] = await db.insert(goalCheckIns).values(input).returning();
  if (!created) {
    throw new Error('Insert did not return a row');
  }
  return created;
};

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
