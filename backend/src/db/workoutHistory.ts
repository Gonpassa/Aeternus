import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm';
import type {
  ExerciseProgressEntry,
  ExerciseWeightEntry,
  WorkoutHistoryCard,
  WorkoutHistoryLine,
  WorkoutSide,
} from '@nee3/shared-types';
import { db } from './index';
import { exercises, routines, workoutSets, workouts } from './schema';

// An emptied set stays as a null-reps tombstone row (see saveSet), so only reps-bearing rows
// are sets that were done.
const doneSet = isNotNull(workoutSets.reps);

const SIDE_ORDER: Record<WorkoutSide, number> = { both: 0, left: 1, right: 2 };

// One card per finished workout, newest first. A line is an Exercise in the order its first
// set was logged, with its sets as a left half, then a right half, each by set number. The
// name is the one saved with the set, so a renamed or deleted Exercise reads as it was done.
export const listWorkoutHistory = async (userId: number): Promise<WorkoutHistoryCard[]> => {
  const finished = await db
    .select({
      id: workouts.id,
      clientId: workouts.clientId,
      startedAt: workouts.startedAt,
      routineName: routines.name,
    })
    .from(workouts)
    .leftJoin(routines, eq(routines.id, workouts.routineId))
    .where(and(eq(workouts.userId, userId), isNotNull(workouts.finishedAt)))
    .orderBy(desc(workouts.startedAt), desc(workouts.id));
  if (finished.length === 0) return [];
  const sets = await db
    .select({ set: workoutSets, weightIsEach: exercises.weightIsEach, kind: exercises.kind })
    .from(workoutSets)
    .leftJoin(exercises, eq(exercises.id, workoutSets.exerciseId))
    .where(
      and(
        inArray(
          workoutSets.workoutId,
          finished.map((workout) => workout.id),
        ),
        doneSet,
      ),
    )
    .orderBy(asc(workoutSets.loggedAt), asc(workoutSets.id));

  const cards: WorkoutHistoryCard[] = [];
  for (const workout of finished) {
    const lines: (WorkoutHistoryLine & { numbers: number[] })[] = [];
    for (const { set, weightIsEach, kind } of sets.filter(
      (one) => one.set.workoutId === workout.id,
    )) {
      let line = lines.find((one) =>
        set.exerciseId === null ? one.name === set.exerciseName : one.exerciseId === set.exerciseId,
      );
      if (!line) {
        line = {
          exerciseId: set.exerciseId,
          name: set.exerciseName,
          weight: null,
          weightIsEach: weightIsEach ?? false,
          kind: kind ?? null,
          sets: [],
          numbers: [],
        };
        lines.push(line);
      }
      if (line.weight === null && set.weight !== null) line.weight = Number(set.weight);
      line.sets.push({
        side: set.side,
        reps: set.reps as number,
        weight: set.weight === null ? null : Number(set.weight),
      });
      line.numbers.push(set.setNumber);
    }
    if (lines.length === 0) continue;
    cards.push({
      clientId: workout.clientId,
      routineName: workout.routineName,
      startedAt: workout.startedAt.toISOString(),
      lines: lines.map(({ numbers, ...line }) => ({
        ...line,
        sets: line.sets
          .map((one, i) => ({ ...one, number: numbers[i] as number }))
          .sort((a, b) => SIDE_ORDER[a.side] - SIDE_ORDER[b.side] || a.number - b.number)
          .map(({ side, reps, weight }) => ({ side, reps, weight })),
      })),
    });
  }
  return cards;
};

// Every weight an Exercise was done at in each finished workout, newest first, each day's
// weights in the order done.
export const listExerciseWeights = async (
  userId: number,
  exerciseId: number,
): Promise<ExerciseWeightEntry[]> => {
  const rows = await db
    .select({
      clientId: workouts.clientId,
      startedAt: workouts.startedAt,
      weight: workoutSets.weight,
    })
    .from(workoutSets)
    .innerJoin(workouts, eq(workouts.id, workoutSets.workoutId))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(workoutSets.exerciseId, exerciseId),
        isNotNull(workouts.finishedAt),
        isNotNull(workoutSets.weight),
        doneSet,
      ),
    )
    .orderBy(desc(workouts.startedAt), desc(workouts.id), asc(workoutSets.loggedAt));
  const entries: ExerciseWeightEntry[] = [];
  for (const row of rows) {
    const weight = Number(row.weight);
    const entry = entries.find((one) => one.clientId === row.clientId);
    if (!entry) {
      entries.push({
        clientId: row.clientId,
        startedAt: row.startedAt.toISOString(),
        weight,
        weights: [weight],
      });
    } else if (!entry.weights.includes(weight)) {
      entry.weights.push(weight);
    }
  }
  return entries;
};

// Each finished workout that has a done set of an Exercise, oldest first, with those sets. A
// swap done under another name still counts, because the sets key on the Exercise id.
export const listExerciseProgress = async (
  userId: number,
  exerciseId: number,
): Promise<ExerciseProgressEntry[]> => {
  const rows = await db
    .select({
      clientId: workouts.clientId,
      startedAt: workouts.startedAt,
      side: workoutSets.side,
      reps: workoutSets.reps,
      weight: workoutSets.weight,
    })
    .from(workoutSets)
    .innerJoin(workouts, eq(workouts.id, workoutSets.workoutId))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(workoutSets.exerciseId, exerciseId),
        isNotNull(workouts.finishedAt),
        doneSet,
      ),
    )
    .orderBy(asc(workouts.startedAt), asc(workouts.id), asc(workoutSets.loggedAt));
  const entries: ExerciseProgressEntry[] = [];
  for (const row of rows) {
    let entry = entries.find((one) => one.clientId === row.clientId);
    if (!entry) {
      entry = { clientId: row.clientId, startedAt: row.startedAt.toISOString(), sets: [] };
      entries.push(entry);
    }
    entry.sets.push({
      side: row.side,
      reps: row.reps as number,
      weight: row.weight === null ? null : Number(row.weight),
    });
  }
  return entries;
};
