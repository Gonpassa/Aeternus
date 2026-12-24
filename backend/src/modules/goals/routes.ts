import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { GOAL_FILE_MAX_BYTES } from '@nee3/shared-types';
import { ensureAuth } from '../../middleware/auth';
import {
  closeGoal,
  createGoal,
  createGoalCheckIn,
  createGoalFile,
  createGoalLink,
  deleteGoalAttachment,
  downloadGoalFile,
  createGoalMilestone,
  createGoalReading,
  deleteGoal,
  deleteGoalMilestone,
  deleteGoalReading,
  deleteGoalTracker,
  getGoal,
  getGoalSummary,
  listGoals,
  setHome,
  updateGoal,
  updateGoalMilestone,
  updateGoalTracker,
} from './controller';

const router = Router();

// Held in memory because the bytes go straight into Postgres; the cap keeps that to 20 MB a
// request, and a larger body is cut off by the parser rather than read in full.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: GOAL_FILE_MAX_BYTES, files: 1 },
  // Multer reads part file names as latin1 unless told otherwise, which garbles "Evaluación.pdf".
  defParamCharset: 'utf8',
}).single('file');

const parseUpload = (req: Request, res: Response, next: NextFunction): void => {
  upload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      res.status(tooBig ? 413 : 400).json({
        error: tooBig ? 'A file can be at most 20 MB.' : 'That upload could not be read.',
      });
      return;
    }
    next(err);
  });
};

router.use(ensureAuth);

router.get('/', listGoals);
router.post('/', createGoal);
// Registered before '/:goalId', which would otherwise match 'summary' and 'home' as goal ids.
router.get('/summary', getGoalSummary);
router.put('/home', setHome);
router.get('/:goalId', getGoal);
router.patch('/:goalId', updateGoal);
router.delete('/:goalId', deleteGoal);
router.post('/:goalId/status', closeGoal);
router.post('/:goalId/milestones', createGoalMilestone);
router.patch('/:goalId/milestones/:milestoneId', updateGoalMilestone);
router.delete('/:goalId/milestones/:milestoneId', deleteGoalMilestone);
// Appending, and deliberately the only write on check-ins: there is no PATCH and no DELETE on
// them, because the history is append-only (ADR 0011).
router.post('/:goalId/check-ins', createGoalCheckIn);

router.post('/:goalId/links', createGoalLink);
router.post('/:goalId/files', parseUpload, createGoalFile);
router.get('/:goalId/files/:attachmentId', downloadGoalFile);
// A link and a file are deleted the same way; neither is edited.
router.delete('/:goalId/attachments/:attachmentId', deleteGoalAttachment);

router.patch('/:goalId/trackers/:trackerId', updateGoalTracker);
router.delete('/:goalId/trackers/:trackerId', deleteGoalTracker);
router.post('/:goalId/trackers/:trackerId/readings', createGoalReading);
// A mistaken reading is deleted; there is no PATCH, because a reading is never edited (ADR 0020).
router.delete('/:goalId/trackers/:trackerId/readings/:readingId', deleteGoalReading);

export default router;
