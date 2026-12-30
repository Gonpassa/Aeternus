import { Request, Response, NextFunction } from 'express';
import type {
  ApiErrorResponse,
  Exercise,
  MuscleArea,
  Routine,
  WorkoutPlanResponse,
} from '@nee3/shared-types';
import {
  countRoutines,
  createExercise as createExerciseRecord,
  createRoutine as createRoutineRecord,
  createSlot,
  deleteRoutine as deleteRoutineRecord,
  deleteSlot,
  findExercise,
  findRoutine,
  findSlot,
  importPlan,
  listExercises,
  listRoutines,
  listSlotsByRoutines,
  orderRoutines,
  orderSlots,
  renameRoutine,
  setSlotExercise,
  updateExercise as updateExerciseRecord,
} from '../../db/workouts';
import type { ExerciseRow } from '../../db/schema';
import { getUserId } from '../../types/request';
import {
  parseExerciseInput,
  parseIdList,
  parseName,
  parsePlanFile,
  parseSlotRequest,
} from './validation';
import { loadStarterPlan } from './loadStarterPlan';

export const badRequest = (res: Response, error: string): void => {
  res.status(400).json({ error } satisfies ApiErrorResponse);
};

export const notFound = (res: Response, what: string): void => {
  res.status(404).json({ error: `${what} not found` } satisfies ApiErrorResponse);
};

const parseId = (raw: string | undefined): number | null => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const serializeExercise = (row: ExerciseRow): Exercise => ({
  id: row.id,
  name: row.name,
  kind: row.kind,
  sets: row.sets,
  setsRight: row.setsRight,
  oneSideAtATime: row.oneSideAtATime,
  range: { min: row.rangeMin, max: row.rangeMax },
  weight: row.weight === null ? null : Number(row.weight),
  weightIsEach: row.weightIsEach,
  note: row.note,
  goesUpOnItsOwn: row.goesUpOnItsOwn,
  muscles:
    row.musclesMain === null || row.musclesHelping === null
      ? null
      : { main: row.musclesMain as MuscleArea[], helps: row.musclesHelping as MuscleArea[] },
});

const loadPlan = async (userId: number): Promise<WorkoutPlanResponse> => {
  const [exerciseRows, routineRows] = await Promise.all([
    listExercises(userId),
    listRoutines(userId),
  ]);
  const slots = await listSlotsByRoutines(routineRows.map((row) => row.id));
  const routines: Routine[] = routineRows.map((routine) => ({
    id: routine.id,
    name: routine.name,
    slots: slots
      .filter((slot) => slot.routineId === routine.id)
      .map((slot) => ({ id: slot.id, exerciseId: slot.exerciseId })),
  }));
  return { plan: { exercises: exerciseRows.map(serializeExercise), routines } };
};

const sendPlan = async (res: Response, userId: number, status = 200): Promise<void> => {
  res.status(status).json(await loadPlan(userId));
};

type Handler = (req: Request, res: Response) => Promise<void>;

export const handle =
  (handler: Handler) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  };

export const getPlan = handle(async (req, res) => {
  await sendPlan(res, getUserId(req));
});

export const createExercise = handle(async (req, res) => {
  const parsed = parseExerciseInput(req.body);
  if (!parsed.ok) return badRequest(res, parsed.error);
  await createExerciseRecord(getUserId(req), parsed.value);
  await sendPlan(res, getUserId(req), 201);
});

// The edit is merged onto the stored Exercise and validated whole, so a PATCH that turns on
// one side at a time without right sets is refused rather than stored half-made.
export const updateExercise = handle(async (req, res) => {
  const userId = getUserId(req);
  const id = parseId(req.params.exerciseId);
  const stored = id === null ? null : await findExercise(id, userId);
  if (id === null || !stored) return notFound(res, 'Exercise');
  const current = serializeExercise(stored);
  const parsed = parseExerciseInput({ ...current, ...(req.body as object) });
  if (!parsed.ok) return badRequest(res, parsed.error);
  await updateExerciseRecord(id, userId, parsed.value);
  await sendPlan(res, userId);
});

export const createRoutine = handle(async (req, res) => {
  const name = parseName(req.body);
  if (!name.ok) return badRequest(res, name.error);
  await createRoutineRecord(getUserId(req), name.value);
  await sendPlan(res, getUserId(req), 201);
});

export const updateRoutine = handle(async (req, res) => {
  const userId = getUserId(req);
  const name = parseName(req.body);
  if (!name.ok) return badRequest(res, name.error);
  const id = parseId(req.params.routineId);
  if (id === null || !(await renameRoutine(id, userId, name.value))) {
    return notFound(res, 'Routine');
  }
  await sendPlan(res, userId);
});

export const deleteRoutine = handle(async (req, res) => {
  const userId = getUserId(req);
  const id = parseId(req.params.routineId);
  if (id === null || !(await deleteRoutineRecord(id, userId))) return notFound(res, 'Routine');
  await sendPlan(res, userId);
});

export const setRoutineOrder = handle(async (req, res) => {
  const userId = getUserId(req);
  const ids = parseIdList(req.body, 'ids', 0);
  if (!ids.ok) return badRequest(res, ids.error);
  if (!(await orderRoutines(userId, ids.value))) {
    return badRequest(res, 'ids must be exactly your routines.');
  }
  await sendPlan(res, userId);
});

// The routine in the path is the user's, and the slot's exercise is one of theirs too.
export const createRoutineSlot = handle(async (req, res) => {
  const userId = getUserId(req);
  const routineId = parseId(req.params.routineId);
  if (routineId === null || !(await findRoutine(routineId, userId))) {
    return notFound(res, 'Routine');
  }
  const exerciseId = parseSlotRequest(req.body);
  if (!exerciseId.ok) return badRequest(res, exerciseId.error);
  if (!(await findExercise(exerciseId.value, userId))) {
    return badRequest(res, 'exerciseId must be an exercise in your library.');
  }
  await createSlot(routineId, exerciseId.value);
  await sendPlan(res, userId, 201);
});

const findOwnedSlot = async (req: Request, userId: number) => {
  const routineId = parseId(req.params.routineId);
  const slotId = parseId(req.params.slotId);
  if (routineId === null || slotId === null) return null;
  if (!(await findRoutine(routineId, userId))) return null;
  return findSlot(routineId, slotId);
};

// A slot keeps its place and takes another exercise, checked like adding one: the routine and
// slot are the user's and the exercise is in their library. The replaced exercise stays there.
export const replaceSlotExercise = handle(async (req, res) => {
  const userId = getUserId(req);
  const slot = await findOwnedSlot(req, userId);
  if (!slot) return notFound(res, 'Slot');
  const exerciseId = parseSlotRequest(req.body);
  if (!exerciseId.ok) return badRequest(res, exerciseId.error);
  if (!(await findExercise(exerciseId.value, userId))) {
    return badRequest(res, 'exerciseId must be an exercise in your library.');
  }
  await setSlotExercise(slot.id, exerciseId.value);
  await sendPlan(res, userId);
});

export const deleteRoutineSlot = handle(async (req, res) => {
  const userId = getUserId(req);
  const slot = await findOwnedSlot(req, userId);
  if (!slot) return notFound(res, 'Slot');
  await deleteSlot(slot.id);
  await sendPlan(res, userId);
});

export const setSlotOrder = handle(async (req, res) => {
  const userId = getUserId(req);
  const routineId = parseId(req.params.routineId);
  if (routineId === null || !(await findRoutine(routineId, userId))) {
    return notFound(res, 'Routine');
  }
  const ids = parseIdList(req.body, 'ids', 0);
  if (!ids.ok) return badRequest(res, ids.error);
  if (!(await orderSlots(routineId, ids.value))) {
    return badRequest(res, 'ids must be exactly this routine’s slots.');
  }
  await sendPlan(res, userId);
});

// A plan is loaded once, into an empty plan: loading it again would double every routine.
export const loadPlanFile = handle(async (req, res) => {
  const userId = getUserId(req);
  const parsed = parsePlanFile(req.body);
  if (!parsed.ok) return badRequest(res, parsed.error);
  if ((await countRoutines(userId)) > 0) {
    res.status(409).json({
      error: 'A plan file loads into an empty plan; remove your routines first.',
    } satisfies ApiErrorResponse);
    return;
  }
  await importPlan(userId, parsed.value);
  await sendPlan(res, userId, 201);
});

// Same rule as loading a plan file: only into an empty plan.
export const useStarterPlan = handle(async (req, res) => {
  const userId = getUserId(req);
  if ((await countRoutines(userId)) > 0) {
    res.status(409).json({
      error: 'The starter plan loads into an empty plan; remove your routines first.',
    } satisfies ApiErrorResponse);
    return;
  }
  await loadStarterPlan(userId);
  await sendPlan(res, userId, 201);
});
