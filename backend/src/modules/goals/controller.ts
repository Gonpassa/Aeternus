import { Request, Response, NextFunction } from 'express';
import type {
  ApiErrorResponse,
  CloseGoalRequest,
  CreateGoalCheckInRequest,
  CreateGoalRequest,
  GoalCheckInResponse,
  GoalMilestoneResponse,
  GoalResponse,
  GoalsResponse,
  GoalSummaryResponse,
  SetGoalHomeRequest,
  UpdateGoalMilestoneRequest,
  UpdateGoalRequest,
} from '@nee3/shared-types';
import {
  closeGoal as closeGoalRecord,
  createCheckIn,
  createGoal as createGoalRecord,
  createMilestone,
  deleteGoal as deleteGoalRecord,
  deleteMilestone as deleteMilestoneRecord,
  findActiveGoalIds,
  findGoalById,
  findMilestoneOwnedByUser,
  listCheckInsByGoal,
  listGoalIdsOpenForCheckIn,
  listGoalsByUser,
  listHomeGoals,
  listMilestonesByGoals,
  setHomeGoals,
  updateGoal as updateGoalRecord,
  updateMilestone as updateMilestoneRecord,
  userHasAnyGoals,
} from '../../db/goals';
import { getUserId } from '../../types/request';
import {
  mostRecentSunday,
  parseAsOf,
  validateCheckInInput,
  validateCloseInput,
  validateGoalInput,
  validateGoalUpdate,
  validateHomeInput,
  validateMilestoneInput,
  validateMilestoneUpdate,
} from './validation';
import {
  multiline,
  sanitizeGoalInput,
  sanitizeGoalUpdate,
  sanitizeMilestoneTitle,
} from './sanitize';
import { serializeCheckIn, serializeMilestone, toGoalColumns, withMilestones } from './serialize';

const notFound = (res: Response, what: string): void => {
  res.status(404).json({ error: `${what} not found` } satisfies ApiErrorResponse);
};

const badRequest = (res: Response, error: string): void => {
  res.status(400).json({ error } satisfies ApiErrorResponse);
};

// Held to a whole positive number, so /goals/Infinity is a goal that is not there rather
// than a failed query.
const parseId = (raw: string | undefined): number | null => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const parseGoalId = (req: Request): number | null => parseId(req.params.goalId);

const loadGoalDetail = async (id: number, userId: number): Promise<GoalResponse | null> => {
  const row = await findGoalById({ id, userId });
  if (!row) return null;
  const [milestones, checkIns] = await Promise.all([
    listMilestonesByGoals({ goalIds: [id] }),
    listCheckInsByGoal({ goalId: id }),
  ]);
  const [goal] = withMilestones([row], milestones);
  if (!goal) return null;
  return { goal: { ...goal, checkIns: checkIns.map(serializeCheckIn) } };
};

export const listGoals = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await listGoalsByUser({ userId: getUserId(req) });
    const milestones = await listMilestonesByGoals({ goalIds: rows.map((row) => row.goal.id) });
    res.status(200).json({ goals: withMilestones(rows, milestones) } satisfies GoalsResponse);
  } catch (err) {
    next(err);
  }
};

// The Goals rail link and the home band read this. The Sunday rule is computed here so the
// client cannot drift from it (ADR 0019).
export const getGoalSummary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const asOfResult = parseAsOf(req.query);
  if (!asOfResult.valid) {
    badRequest(res, asOfResult.error);
    return;
  }
  try {
    const userId = getUserId(req);
    const [homeRows, openCheckInGoalIds, hasAnyGoals] = await Promise.all([
      listHomeGoals({ userId }),
      listGoalIdsOpenForCheckIn({ userId, since: mostRecentSunday(asOfResult.asOf) }),
      userHasAnyGoals({ userId }),
    ]);
    const milestones = await listMilestonesByGoals({ goalIds: homeRows.map((row) => row.goal.id) });
    const response: GoalSummaryResponse = {
      homeGoals: withMilestones(homeRows, milestones),
      openCheckInCount: openCheckInGoalIds.length,
      openCheckInGoalIds,
      hasAnyGoals,
    };
    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
};

export const createGoal = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const validation = validateGoalInput(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  const body = req.body as CreateGoalRequest;
  try {
    const userId = getUserId(req);
    const id = await createGoalRecord(
      { userId, ...toGoalColumns(sanitizeGoalInput(body)) } as Parameters<
        typeof createGoalRecord
      >[0],
      (body.milestones ?? []).map((milestone) => ({
        title: sanitizeMilestoneTitle(milestone.title),
        targetDate: milestone.targetDate ?? null,
      })),
    );
    const created = await loadGoalDetail(id, userId);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
};

export const getGoal = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  try {
    const detail = await loadGoalDetail(goalId, getUserId(req));
    if (!detail) return notFound(res, 'Goal');
    res.status(200).json(detail);
  } catch (err) {
    next(err);
  }
};

export const updateGoal = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  const validation = validateGoalUpdate(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  try {
    const userId = getUserId(req);
    const updated = await updateGoalRecord({
      id: goalId,
      userId,
      values: toGoalColumns(sanitizeGoalUpdate(req.body as UpdateGoalRequest)),
    });
    if (!updated) return notFound(res, 'Goal');
    res.status(200).json(await loadGoalDetail(goalId, userId));
  } catch (err) {
    next(err);
  }
};

export const deleteGoal = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  try {
    const deleted = await deleteGoalRecord({ id: goalId, userId: getUserId(req) });
    if (!deleted) return notFound(res, 'Goal');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// Achieved and let go are the two ways a goal ends, and both carry a note (ADR 0019). Neither
// is the other's failure state, and neither can be undone from here.
export const closeGoal = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  const validation = validateCloseInput(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  const { status, note } = req.body as CloseGoalRequest;
  try {
    const userId = getUserId(req);
    const closed = await closeGoalRecord({
      id: goalId,
      userId,
      status,
      note: multiline(note) as string,
    });
    if (!closed) {
      const existing = await findGoalById({ id: goalId, userId });
      if (!existing) return notFound(res, 'Goal');
      res.status(409).json({ error: 'This goal has already ended.' } satisfies ApiErrorResponse);
      return;
    }
    res.status(200).json(await loadGoalDetail(goalId, userId));
  } catch (err) {
    next(err);
  }
};

export const setHome = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const validation = validateHomeInput(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  const { goalIds } = req.body as SetGoalHomeRequest;
  try {
    const userId = getUserId(req);
    const active = await findActiveGoalIds({ userId, ids: goalIds });
    if (active.length !== goalIds.length) {
      badRequest(res, 'Only your own active goals can be on home.');
      return;
    }
    await setHomeGoals({ userId, goalIds });
    const rows = await listHomeGoals({ userId });
    const milestones = await listMilestonesByGoals({ goalIds: rows.map((row) => row.goal.id) });
    res.status(200).json({ goals: withMilestones(rows, milestones) } satisfies GoalsResponse);
  } catch (err) {
    next(err);
  }
};

export const createGoalCheckIn = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  try {
    const row = await findGoalById({ id: goalId, userId: getUserId(req) });
    if (!row) return notFound(res, 'Goal');
    const validation = validateCheckInInput(req.body, {
      hasMeasure: row.goal.measureName !== null,
    });
    if (!validation.valid) {
      badRequest(res, validation.error);
      return;
    }
    if (row.goal.status !== 'active') {
      res.status(409).json({ error: 'This goal has already ended.' } satisfies ApiErrorResponse);
      return;
    }
    const body = req.body as CreateGoalCheckInRequest;
    const checkIn = await createCheckIn({
      goalId,
      localDate: body.localDate,
      note: multiline(body.note),
      value: body.value === undefined || body.value === null ? null : String(body.value),
      direction: body.direction ?? null,
    });
    res.status(201).json({ checkIn: serializeCheckIn(checkIn) } satisfies GoalCheckInResponse);
  } catch (err) {
    next(err);
  }
};

export const createGoalMilestone = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  const validation = validateMilestoneInput(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  try {
    const goal = await findGoalById({ id: goalId, userId: getUserId(req) });
    if (!goal) return notFound(res, 'Goal');
    const body = req.body as { title: string; targetDate?: string | null };
    const milestone = await createMilestone({
      goalId,
      title: sanitizeMilestoneTitle(body.title),
      targetDate: body.targetDate ?? null,
    });
    res
      .status(201)
      .json({ milestone: serializeMilestone(milestone) } satisfies GoalMilestoneResponse);
  } catch (err) {
    next(err);
  }
};

export const updateGoalMilestone = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const milestoneId = parseId(req.params.milestoneId);
  if (goalId === null || milestoneId === null) return notFound(res, 'Milestone');
  const validation = validateMilestoneUpdate(req.body);
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  const body = req.body as UpdateGoalMilestoneRequest;
  try {
    const existing = await findMilestoneOwnedByUser({
      goalId,
      milestoneId,
      userId: getUserId(req),
    });
    if (!existing) return notFound(res, 'Milestone');
    const updated = await updateMilestoneRecord({
      id: milestoneId,
      values: {
        ...(body.title !== undefined && { title: sanitizeMilestoneTitle(body.title) }),
        ...(body.targetDate !== undefined && { targetDate: body.targetDate }),
        // Ticking records when; unticking clears it, since a milestone is only a fact while it holds.
        ...(body.done !== undefined && {
          doneAt: body.done ? (existing.doneAt ?? new Date()) : null,
        }),
      },
    });
    res
      .status(200)
      .json({ milestone: serializeMilestone(updated ?? existing) } satisfies GoalMilestoneResponse);
  } catch (err) {
    next(err);
  }
};

export const deleteGoalMilestone = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const milestoneId = parseId(req.params.milestoneId);
  if (goalId === null || milestoneId === null) return notFound(res, 'Milestone');
  try {
    const existing = await findMilestoneOwnedByUser({
      goalId,
      milestoneId,
      userId: getUserId(req),
    });
    if (!existing) return notFound(res, 'Milestone');
    await deleteMilestoneRecord({ id: milestoneId });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
