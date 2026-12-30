import type { WorkoutPlan } from '@nee3/shared-types';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { NewRoutineForm } from '../NewRoutineForm/NewRoutineForm.tsx';
import { PlanFileLoader } from '../PlanFileLoader/PlanFileLoader.tsx';
import { RoutineSection } from '../RoutineSection/RoutineSection.tsx';

export function RoutinesTab({ plan, editing }: { plan: WorkoutPlan; editing: boolean }) {
  return (
    <Stack direction="column" gap="6">
      {plan.routines.length === 0 && (
        <Stack direction="column" gap="2" align="start">
          <Text variant="muted">No routines yet.</Text>
          <PlanFileLoader />
        </Stack>
      )}
      {plan.routines.map((routine, index) => (
        <RoutineSection
          key={routine.id}
          plan={plan}
          routine={routine}
          turn={index + 1}
          editing={editing}
        />
      ))}
      <NewRoutineForm />
    </Stack>
  );
}
