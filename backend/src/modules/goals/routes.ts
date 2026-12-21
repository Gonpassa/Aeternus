import { Router } from 'express';
import { ensureAuth } from '../../middleware/auth';
import {
  closeGoal,
  createGoal,
  createGoalCheckIn,
  createGoalMilestone,
  deleteGoal,
  deleteGoalMilestone,
  getGoal,
  getGoalSummary,
  listGoals,
  setHome,
  updateGoal,
  updateGoalMilestone,
} from './controller';

const router = Router();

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

export default router;
