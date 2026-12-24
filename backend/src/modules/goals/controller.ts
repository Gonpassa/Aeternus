import { Request, Response, NextFunction } from 'express';
import type {
  ApiErrorResponse,
  CloseGoalRequest,
  CreateGoalLinkRequest,
  GoalAttachmentResponse,
  CreateGoalCheckInRequest,
  CreateGoalRequest,
  CreateReadingRequest,
  GoalCheckInResponse,
  GoalMilestoneResponse,
  GoalResponse,
  GoalsResponse,
  ReadingResponse,
  GoalSummaryResponse,
  GoalWithMilestones,
  SetGoalHomeRequest,
  UpdateGoalMilestoneRequest,
  UpdateGoalRequest,
  UpdateTrackerRequest,
} from '@nee3/shared-types';
import {
  closeGoal as closeGoalRecord,
  createCheckIn,
  createGoal as createGoalRecord,
  createFileAttachment,
  createLinkAttachment,
  createMilestone,
  deleteAttachment as deleteAttachmentRecord,
  findAttachmentOwnedByUser,
  findFileBytes,
  listAttachmentsByGoal,
  createReading as createReadingRecord,
  deleteReading as deleteReadingRecord,
  deleteTracker as deleteTrackerRecord,
  updateTracker as updateTrackerRecord,
  findProgressFieldByGoal,
  findReadingInTracker,
  findTrackerOwnedByUser,
  listFieldsByTracker,
  listProgressByGoals,
  listTrackersByGoal,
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
import type { Goal } from '../../db/schema';
import { getUserId } from '../../types/request';
import {
  mostRecentSunday,
  parseAsOf,
  validateCheckInInput,
  validateCloseInput,
  validateFileInput,
  validateLinkInput,
  validateGoalInput,
  validateGoalUpdate,
  validateHomeInput,
  validateMilestoneInput,
  validateMilestoneUpdate,
  validateReadingInput,
  validateTrackerUpdate,
} from './validation';
import {
  multiline,
  sanitizeFileName,
  sanitizeLink,
  sanitizeGoalInput,
  sanitizeGoalUpdate,
  sanitizeMilestoneTitle,
  sanitizeTrackers,
  sanitizeTrackerUpdate,
} from './sanitize';
import {
  serializeAttachment,
  serializeCheckIn,
  serializeMilestone,
  serializeTrackers,
  withMilestones,
} from './serialize';

// Node refuses header characters above U+00FF, so the name goes both as an ASCII fallback and
// as an RFC 5987 filename* that carries it whole.
const contentDisposition = (name: string): string => {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
};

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

// Goals with their milestones and progress field, which is all a list card or the home band draws.
const withDetail = async (rows: Goal[]): Promise<GoalWithMilestones[]> => {
  const goalIds = rows.map((row) => row.id);
  const [milestones, progress] = await Promise.all([
    listMilestonesByGoals({ goalIds }),
    listProgressByGoals({ goalIds }),
  ]);
  return withMilestones(rows, milestones, progress);
};

const loadGoalDetail = async (id: number, userId: number): Promise<GoalResponse | null> => {
  const row = await findGoalById({ id, userId });
  if (!row) return null;
  const [milestones, checkIns, trackerRows, progress, attachments] = await Promise.all([
    listMilestonesByGoals({ goalIds: [id] }),
    listCheckInsByGoal({ goalId: id }),
    listTrackersByGoal({ goalId: id }),
    listProgressByGoals({ goalIds: [id] }),
    listAttachmentsByGoal({ goalId: id }),
  ]);
  const [goal] = withMilestones([row], milestones, progress);
  if (!goal) return null;
  return {
    goal: {
      ...goal,
      attachments: attachments.map(serializeAttachment),
      trackers: serializeTrackers(trackerRows),
      checkIns: checkIns.map(serializeCheckIn),
    },
  };
};

export const listGoals = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await listGoalsByUser({ userId: getUserId(req) });
    res.status(200).json({ goals: await withDetail(rows) } satisfies GoalsResponse);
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
    const response: GoalSummaryResponse = {
      homeGoals: await withDetail(homeRows),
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
      { userId, ...sanitizeGoalInput(body) },
      (body.milestones ?? []).map((milestone) => ({
        title: sanitizeMilestoneTitle(milestone.title),
        targetDate: milestone.targetDate ?? null,
      })),
      sanitizeTrackers(body.trackers),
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
    const body = req.body as UpdateGoalRequest;
    const addsProgressField = (body.trackers ?? []).some((tracker) =>
      tracker.fields.some((field) => field.progress),
    );
    if (addsProgressField && !(await findGoalById({ id: goalId, userId }))) {
      return notFound(res, 'Goal');
    }
    if (addsProgressField && (await findProgressFieldByGoal({ goalId }))) {
      badRequest(res, 'This goal already has a field driving its progress.');
      return;
    }
    const updated = await updateGoalRecord({
      id: goalId,
      userId,
      values: sanitizeGoalUpdate(body),
      trackers: sanitizeTrackers(body.trackers),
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
    res.status(200).json({ goals: await withDetail(rows) } satisfies GoalsResponse);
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
    const progressField = await findProgressFieldByGoal({ goalId });
    const validation = validateCheckInInput(req.body, {
      progressKind: progressField?.kind ?? null,
    });
    if (!validation.valid) {
      badRequest(res, validation.error);
      return;
    }
    if (row.status !== 'active') {
      res.status(409).json({ error: 'This goal has already ended.' } satisfies ApiErrorResponse);
      return;
    }
    const body = req.body as CreateGoalCheckInRequest;
    const checkIn = await createCheckIn({
      goalId,
      localDate: body.localDate,
      note: multiline(body.note),
      direction: body.direction ?? null,
      reading:
        body.reading && progressField
          ? {
              trackerId: progressField.trackerId,
              fieldId: progressField.id,
              value: body.reading.value,
              right: body.reading.right ?? null,
            }
          : null,
    });
    res.status(201).json({ checkIn: serializeCheckIn(checkIn) } satisfies GoalCheckInResponse);
  } catch (err) {
    next(err);
  }
};

// A reading is added to one tracker and deleted, never edited (ADR 0020). It need not hold a
// value for every field, since a check-in saves the progress field alone.
export const createGoalReading = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const trackerId = parseId(req.params.trackerId);
  if (goalId === null || trackerId === null) return notFound(res, 'Tracker');
  try {
    const tracker = await findTrackerOwnedByUser({ goalId, trackerId, userId: getUserId(req) });
    if (!tracker) return notFound(res, 'Tracker');
    const fields = await listFieldsByTracker({ trackerId });
    const validation = validateReadingInput(req.body, fields);
    if (!validation.valid) {
      badRequest(res, validation.error);
      return;
    }
    const body = req.body as CreateReadingRequest;
    const readingId = await createReadingRecord({
      trackerId,
      localDate: body.localDate,
      values: body.values.map((entry) => ({
        fieldId: entry.fieldId,
        value: entry.value,
        right: entry.right ?? null,
      })),
    });
    const rows = await listTrackersByGoal({ goalId });
    const reading = serializeTrackers(rows)
      .flatMap((candidate) => candidate.readings)
      .find((candidate) => candidate.id === readingId);
    res.status(201).json({ reading } satisfies Partial<ReadingResponse>);
  } catch (err) {
    next(err);
  }
};

export const deleteGoalReading = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const trackerId = parseId(req.params.trackerId);
  const readingId = parseId(req.params.readingId);
  if (goalId === null || trackerId === null || readingId === null) {
    return notFound(res, 'Reading');
  }
  try {
    const tracker = await findTrackerOwnedByUser({ goalId, trackerId, userId: getUserId(req) });
    if (!tracker) return notFound(res, 'Reading');
    const reading = await findReadingInTracker({ trackerId, readingId });
    if (!reading) return notFound(res, 'Reading');
    await deleteReadingRecord({ id: readingId });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// A saved tracker's names, units and progress start, target and kind can be changed; its field
// kinds cannot, so every stored reading stays valid.
export const updateGoalTracker = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const trackerId = parseId(req.params.trackerId);
  if (goalId === null || trackerId === null) return notFound(res, 'Tracker');
  try {
    const userId = getUserId(req);
    const tracker = await findTrackerOwnedByUser({ goalId, trackerId, userId });
    if (!tracker) return notFound(res, 'Tracker');
    const stored = await listFieldsByTracker({ trackerId });
    const validation = validateTrackerUpdate(
      req.body as { name?: unknown; fields?: unknown },
      stored,
    );
    if (!validation.valid) {
      badRequest(res, validation.error);
      return;
    }
    await updateTrackerRecord({
      id: trackerId,
      input: sanitizeTrackerUpdate(req.body as UpdateTrackerRequest, stored),
    });
    res.status(200).json(await loadGoalDetail(goalId, userId));
  } catch (err) {
    next(err);
  }
};

export const deleteGoalTracker = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const trackerId = parseId(req.params.trackerId);
  if (goalId === null || trackerId === null) return notFound(res, 'Tracker');
  try {
    const tracker = await findTrackerOwnedByUser({ goalId, trackerId, userId: getUserId(req) });
    if (!tracker) return notFound(res, 'Tracker');
    await deleteTrackerRecord({ id: trackerId });
    res.status(204).send();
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

export const createGoalLink = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  const validation = validateLinkInput(req.body ?? {});
  if (!validation.valid) {
    badRequest(res, validation.error);
    return;
  }
  try {
    if (!(await findGoalById({ id: goalId, userId: getUserId(req) }))) {
      return notFound(res, 'Goal');
    }
    const attachment = await createLinkAttachment({
      goalId,
      ...sanitizeLink(req.body as CreateGoalLinkRequest),
    });
    res
      .status(201)
      .json({ attachment: serializeAttachment(attachment) } satisfies GoalAttachmentResponse);
  } catch (err) {
    next(err);
  }
};

export const createGoalFile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  if (goalId === null) return notFound(res, 'Goal');
  const body = (req.body ?? {}) as { title?: unknown; localDate?: unknown };
  const validation = validateFileInput(body, req.file);
  if (!validation.valid || !req.file) {
    badRequest(res, validation.valid ? 'Choose a photo or a PDF.' : validation.error);
    return;
  }
  try {
    if (!(await findGoalById({ id: goalId, userId: getUserId(req) }))) {
      return notFound(res, 'Goal');
    }
    const { title, localDate } = sanitizeLink({
      title: String(body.title),
      localDate: body.localDate as string | null,
    });
    const attachment = await createFileAttachment({
      goalId,
      title,
      localDate,
      fileName: sanitizeFileName(req.file.originalname),
      contentType: req.file.mimetype,
      data: req.file.buffer,
    });
    res
      .status(201)
      .json({ attachment: serializeAttachment(attachment) } satisfies GoalAttachmentResponse);
  } catch (err) {
    next(err);
  }
};

// Served with the content type stored at upload and `nosniff`, so the browser opens it as
// exactly what was checked on the way in, never as something it guesses from the bytes.
export const downloadGoalFile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const attachmentId = parseId(req.params.attachmentId);
  if (goalId === null || attachmentId === null) return notFound(res, 'File');
  try {
    const attachment = await findAttachmentOwnedByUser({
      goalId,
      attachmentId,
      userId: getUserId(req),
    });
    if (!attachment || attachment.kind !== 'file' || !attachment.contentType) {
      return notFound(res, 'File');
    }
    const data = await findFileBytes({ attachmentId });
    if (!data) return notFound(res, 'File');
    res.set({
      'Content-Type': attachment.contentType,
      'Content-Length': String(data.length),
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': contentDisposition(attachment.fileName ?? 'file'),
      'Cache-Control': 'private, no-store',
    });
    res.status(200).send(data);
  } catch (err) {
    next(err);
  }
};

export const deleteGoalAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const goalId = parseGoalId(req);
  const attachmentId = parseId(req.params.attachmentId);
  if (goalId === null || attachmentId === null) return notFound(res, 'Attachment');
  try {
    const existing = await findAttachmentOwnedByUser({
      goalId,
      attachmentId,
      userId: getUserId(req),
    });
    if (!existing) return notFound(res, 'Attachment');
    await deleteAttachmentRecord({ id: attachmentId });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
