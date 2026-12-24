import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useWorkoutPlan } from '../../api/workoutHooks.ts';
import { ExerciseDetailBody } from './ExerciseDetailBody/ExerciseDetailBody.tsx';

// One exercise on its own page, found in the plan by id.
export function ExerciseDetail({
  exerciseId,
  routineId,
}: {
  exerciseId: number;
  routineId?: number;
}) {
  const plan = useWorkoutPlan();
  if (plan.isPending) return <LoadingGate minH="30vh" />;
  if (plan.isError) return <Text variant="muted">Your plan could not be loaded.</Text>;
  const exercise = plan.data?.exercises.find((one) => one.id === exerciseId);
  if (!plan.data || !exercise)
    return <Text variant="muted">This exercise is not in your library.</Text>;
  return <ExerciseDetailBody plan={plan.data} exercise={exercise} routineId={routineId} />;
}
