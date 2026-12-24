import { Router } from 'express';
import { ensureAuth } from '../../middleware/auth';
import {
  createExercise,
  createRoutine,
  createRoutineSlot,
  deleteRoutine,
  deleteRoutineSlot,
  getPlan,
  loadPlanFile,
  replaceSlotExercise,
  setRoutineOrder,
  setSlotOrder,
  updateExercise,
  updateRoutine,
} from './controller';

const router = Router();

router.use(ensureAuth);

router.get('/plan', getPlan);
router.post('/plan/import', loadPlanFile);
router.post('/exercises', createExercise);
router.patch('/exercises/:exerciseId', updateExercise);
router.post('/routines', createRoutine);
// Registered before '/routines/:routineId', which would otherwise match 'order' as an id.
router.put('/routines/order', setRoutineOrder);
router.patch('/routines/:routineId', updateRoutine);
router.delete('/routines/:routineId', deleteRoutine);
router.post('/routines/:routineId/slots', createRoutineSlot);
router.put('/routines/:routineId/slots/order', setSlotOrder);
router.patch('/routines/:routineId/slots/:slotId', replaceSlotExercise);
router.delete('/routines/:routineId/slots/:slotId', deleteRoutineSlot);

export default router;
