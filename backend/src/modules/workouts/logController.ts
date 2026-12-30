import type {
  ExerciseWeightsResponse,
  OpenWorkout,
  ExerciseProgressResponse,
  WorkoutHistoryResponse,
  WeightOutcome,
  WorkoutStateResponse,
  WorkoutSummaryLine,
  WorkoutSummaryResponse,
} from '@nee3/shared-types';
import { findExercise, listExercises, listRoutines } from '../../db/workouts';
import {
  deleteWorkout,
  findOpenWorkout,
  findWorkout,
  finishWorkout,
  lastFinishedRoutineId,
  listLoggedSets,
  routineExists,
  saveSet,
  type AppliedWeight,
} from '../../db/workoutLog';
import type { ExerciseRow, WorkoutRow } from '../../db/schema';
import {
  listExerciseProgress,
  listExerciseWeights,
  listWorkoutHistory,
} from '../../db/workoutHistory';
import { getUserId } from '../../types/request';
import { badRequest, handle, notFound } from './controller';
import { expectedSets, progress } from './progression';
import { parseNewWeights, parseSetRequest } from './validation';

export const putSet = handle(async (req, res) => {
  const userId = getUserId(req);
  const parsed = parseSetRequest(req.body);
  if (!parsed.ok) return badRequest(res, parsed.error);
  const exercise = await findExercise(parsed.value.exerciseId, userId);
  if (!exercise) return notFound(res, 'Exercise');
  const { routineId } = parsed.value.workout;
  if (routineId !== null && !(await routineExists(userId, routineId))) {
    return notFound(res, 'Routine');
  }
  await saveSet(userId, parsed.value, exercise.name);
  res.status(204).end();
});

const openWorkoutResponse = async (row: WorkoutRow): Promise<OpenWorkout> => {
  const sets = await listLoggedSets(row.id);
  return {
    clientId: row.clientId,
    routineId: row.routineId,
    startedAt: row.startedAt.toISOString(),
    sets: sets.map((set) => ({
      clientId: set.clientId,
      exerciseId: set.exerciseId as number,
      setNumber: set.setNumber,
      side: set.side,
      reps: set.reps as number,
      weight: set.weight === null ? null : Number(set.weight),
      loggedAt: set.loggedAt.toISOString(),
    })),
  };
};

export const getState = handle(async (req, res) => {
  const userId = getUserId(req);
  const routineRows = await listRoutines(userId);
  const lastRoutineId = await lastFinishedRoutineId(userId);
  const lastIndex = routineRows.findIndex((routine) => routine.id === lastRoutineId);
  const next = routineRows[(lastIndex + 1) % Math.max(routineRows.length, 1)];
  const open = await findOpenWorkout(userId);
  res.json({
    nextRoutineId: next?.id ?? null,
    open: open ? await openWorkoutResponse(open) : null,
  } satisfies WorkoutStateResponse);
});

interface PlannedLine {
  line: WorkoutSummaryLine;
  applied: AppliedWeight;
}

// What finishing would do, line by line, for each Exercise with a set logged. An Exercise
// with none is not part of this workout, so its weight and count are left alone.
const summarize = async (userId: number, workout: WorkoutRow): Promise<PlannedLine[]> => {
  const logged = await listLoggedSets(workout.id);
  const library = new Map<number, ExerciseRow>(
    (await listExercises(userId)).map((row) => [row.id, row]),
  );
  const order: number[] = [];
  for (const set of logged) {
    if (set.exerciseId !== null && library.has(set.exerciseId) && !order.includes(set.exerciseId)) {
      order.push(set.exerciseId);
    }
  }
  return order.map((exerciseId) => {
    const exercise = library.get(exerciseId) as ExerciseRow;
    const slots = expectedSets({
      sets: exercise.sets,
      setsRight: exercise.setsRight,
      oneSideAtATime: exercise.oneSideAtATime,
    }).map(({ setNumber, side }) => {
      const set = logged.find(
        (one) => one.exerciseId === exerciseId && one.setNumber === setNumber && one.side === side,
      );
      return {
        side,
        reps: set?.reps ?? null,
        weight: set?.weight == null ? null : Number(set.weight),
      };
    });
    const planWeight = exercise.weight === null ? null : Number(exercise.weight);
    // Today's weight is the lift's last set in set order; a lift changed mid-workout starts the
    // next one from it, and a one-off day does not count toward the three short workouts.
    const weight =
      slots.flatMap((slot) => (slot.weight === null ? [] : [slot.weight])).at(-1) ?? planWeight;
    const changed = weight !== planWeight;
    const result = progress({
      weight,
      goesUpOnItsOwn: exercise.goesUpOnItsOwn,
      shortWorkoutsInARow: changed ? 0 : exercise.shortWorkoutsInARow,
      everySetReachedTheTop: slots.every(
        (slot) => slot.reps !== null && slot.reps >= exercise.rangeMax,
      ),
    });
    const outcome: WeightOutcome = result.outcome;
    return {
      line: {
        exerciseId,
        name: exercise.name,
        sets: slots,
        outcome,
        weight,
        planWeight,
        nextWeight: result.weight,
      },
      applied: {
        exerciseId,
        weight: result.weight,
        shortWorkoutsInARow: changed ? 0 : result.shortWorkoutsInARow,
      },
    };
  });
};

export const getSummary = handle(async (req, res) => {
  const userId = getUserId(req);
  const workout = await findWorkout(userId, String(req.params.clientId));
  if (!workout) return notFound(res, 'Workout');
  const planned = await summarize(userId, workout);
  res.json({ lines: planned.map((entry) => entry.line) } satisfies WorkoutSummaryResponse);
});

export const finish = handle(async (req, res) => {
  const userId = getUserId(req);
  const newWeights = parseNewWeights(req.body);
  if (!newWeights.ok) return badRequest(res, newWeights.error);
  const workout = await findWorkout(userId, String(req.params.clientId));
  if (!workout) return notFound(res, 'Workout');
  if (workout.finishedAt) return void res.json({ lines: [] } satisfies WorkoutSummaryResponse);
  const planned = await summarize(userId, workout);
  const lines = planned.map(({ line, applied }) => {
    const chosen = newWeights.value[line.exerciseId];
    if (line.outcome !== 'add-load' || chosen === undefined) return { line, applied };
    return {
      line: { ...line, nextWeight: chosen },
      applied: { ...applied, weight: chosen },
    };
  });
  await finishWorkout(
    userId,
    workout.clientId,
    lines.map((entry) => entry.applied),
  );
  res.json({ lines: lines.map((entry) => entry.line) } satisfies WorkoutSummaryResponse);
});

export const discard = handle(async (req, res) => {
  if (!(await deleteWorkout(getUserId(req), String(req.params.clientId)))) {
    return notFound(res, 'Workout');
  }
  res.status(204).end();
});

export const getHistory = handle(async (req, res) => {
  const workoutCards = await listWorkoutHistory(getUserId(req));
  res.json({ workouts: workoutCards } satisfies WorkoutHistoryResponse);
});

export const getExerciseWeights = handle(async (req, res) => {
  const exerciseId = Number(req.params.exerciseId);
  if (!Number.isInteger(exerciseId) || exerciseId <= 0) return notFound(res, 'Exercise');
  const entries = await listExerciseWeights(getUserId(req), exerciseId);
  res.json({ entries } satisfies ExerciseWeightsResponse);
});

export const getExerciseProgress = handle(async (req, res) => {
  const exerciseId = Number(req.params.exerciseId);
  if (!Number.isInteger(exerciseId) || exerciseId <= 0) return notFound(res, 'Exercise');
  const entries = await listExerciseProgress(getUserId(req), exerciseId);
  res.json({ entries } satisfies ExerciseProgressResponse);
});
