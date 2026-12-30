import { importPlan } from '../../db/workouts';
import { starterPlan } from './starterPlan';
import { parsePlanFile } from './validation';

// Goes through parsePlanFile like a loaded plan file, so the starter plan is held to the
// same rules and a mistake in it fails here instead of half-loading.
export const loadStarterPlan = async (userId: number): Promise<void> => {
  const parsed = parsePlanFile(starterPlan);
  if (!parsed.ok) throw new Error(`The starter plan is not a valid plan file: ${parsed.error}`);
  await importPlan(userId, parsed.value);
};
