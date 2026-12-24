import { and, asc, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { WorkoutSetRequest } from '@nee3/shared-types';
import { db } from './index';
import {
  exercises,
  routines,
  workoutSets,
  workouts,
  type WorkoutRow,
  type WorkoutSetRow,
} from './schema';

// A set is one row per phone id. The workout it belongs to is made by the first set that names
// it, so a workout started with no signal still lands. An older resend loses to a newer change
// (`loggedAt` is the phone's clock), and an emptied set stays as a null row so it cannot be
// brought back by one.
export const saveSet = async (
  userId: number,
  input: WorkoutSetRequest,
  exerciseName: string,
): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx
      .insert(workouts)
      .values({
        userId,
        clientId: input.workout.clientId,
        routineId: input.workout.routineId,
        startedAt: new Date(input.workout.startedAt),
      })
      .onConflictDoNothing();
    const [workout] = await tx
      .select({ id: workouts.id })
      .from(workouts)
      .where(and(eq(workouts.userId, userId), eq(workouts.clientId, input.workout.clientId)));
    if (!workout) throw new Error('Workout was not found after insert');
    await tx
      .insert(workoutSets)
      .values({
        userId,
        workoutId: workout.id,
        clientId: input.clientId,
        exerciseId: input.exerciseId,
        exerciseName,
        setNumber: input.setNumber,
        side: input.side,
        reps: input.reps,
        weight: input.weight === null ? null : String(input.weight),
        loggedAt: new Date(input.loggedAt),
      })
      .onConflictDoUpdate({
        target: [workoutSets.userId, workoutSets.clientId],
        set: {
          reps: sql`excluded.reps`,
          weight: sql`excluded.weight`,
          loggedAt: sql`excluded.logged_at`,
        },
        setWhere: sql`excluded.logged_at > ${workoutSets.loggedAt}`,
      });
  });
};

export const findWorkout = async (userId: number, clientId: string): Promise<WorkoutRow | null> => {
  const [row] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.userId, userId), eq(workouts.clientId, clientId)));
  return row ?? null;
};

export const findOpenWorkout = async (userId: number): Promise<WorkoutRow | null> => {
  const [row] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.userId, userId), isNull(workouts.finishedAt)))
    .orderBy(desc(workouts.startedAt))
    .limit(1);
  return row ?? null;
};

export const listLoggedSets = (workoutId: number): Promise<WorkoutSetRow[]> =>
  db
    .select()
    .from(workoutSets)
    .where(and(eq(workoutSets.workoutId, workoutId), isNotNull(workoutSets.reps)))
    .orderBy(asc(workoutSets.loggedAt), asc(workoutSets.id));

export const deleteWorkout = async (userId: number, clientId: string): Promise<boolean> => {
  const rows = await db
    .delete(workouts)
    .where(and(eq(workouts.userId, userId), eq(workouts.clientId, clientId)))
    .returning({ id: workouts.id });
  return rows.length > 0;
};

// The routine of the last finished workout, which sets the next one's turn.
export const lastFinishedRoutineId = async (userId: number): Promise<number | null> => {
  const [row] = await db
    .select({ routineId: workouts.routineId })
    .from(workouts)
    .where(and(eq(workouts.userId, userId), isNotNull(workouts.finishedAt)))
    .orderBy(desc(workouts.finishedAt))
    .limit(1);
  return row?.routineId ?? null;
};

export interface AppliedWeight {
  exerciseId: number;
  weight: number | null;
  shortWorkoutsInARow: number;
}

// Ends the workout once. Another finish of the same workout finds it ended and applies
// nothing, so a resent request cannot raise a weight twice.
export const finishWorkout = async (
  userId: number,
  clientId: string,
  applied: AppliedWeight[],
): Promise<boolean> =>
  db.transaction(async (tx) => {
    const ended = await tx
      .update(workouts)
      .set({ finishedAt: new Date() })
      .where(
        and(
          eq(workouts.userId, userId),
          eq(workouts.clientId, clientId),
          isNull(workouts.finishedAt),
        ),
      )
      .returning({ id: workouts.id });
    if (ended.length === 0) return false;
    for (const change of applied) {
      await tx
        .update(exercises)
        .set({
          weight: change.weight === null ? null : String(change.weight),
          shortWorkoutsInARow: change.shortWorkoutsInARow,
        })
        .where(and(eq(exercises.id, change.exerciseId), eq(exercises.userId, userId)));
    }
    return true;
  });

export const routineExists = async (userId: number, routineId: number): Promise<boolean> => {
  const [row] = await db
    .select({ id: routines.id })
    .from(routines)
    .where(and(eq(routines.id, routineId), eq(routines.userId, userId)));
  return Boolean(row);
};
