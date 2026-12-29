import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { SideColumnLayout } from '../../../../atoms/SideColumnLayout/SideColumnLayout.tsx';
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
  if (plan.isPending)
    return (
      <SideColumnLayout>
        <LoadingGate minH="30vh" />
      </SideColumnLayout>
    );
  if (plan.isError)
    return (
      <SideColumnLayout>
        <Text variant="muted">Your plan could not be loaded.</Text>
      </SideColumnLayout>
    );
  const exercise = plan.data?.exercises.find((one) => one.id === exerciseId);
  if (!plan.data || !exercise)
    return (
      <SideColumnLayout>
        <Text variant="muted">This exercise is not in your library.</Text>
      </SideColumnLayout>
    );
  return <ExerciseDetailBody plan={plan.data} exercise={exercise} routineId={routineId} />;
}
