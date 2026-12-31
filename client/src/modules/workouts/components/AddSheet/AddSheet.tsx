import type { WorkoutPlan } from '@nee3/shared-types';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateExercise } from '../../api/workoutHooks.ts';
import { addedExercise, sortedExercises } from '../../utils/planUsage.ts';
import { ExercisePicker } from '../ExercisePicker/ExercisePicker.tsx';

// Adds an exercise to the workout in progress for today only, listing the library exercises not
// already on today's cards. The plan page makes lasting changes.
export function AddSheet({
  plan,
  onToday,
  onPick,
  onClose,
}: {
  plan: WorkoutPlan;
  onToday: number[];
  onPick: (exerciseId: number) => void;
  onClose: () => void;
}) {
  const create = useCreateExercise();
  return (
    <Dialog open onClose={onClose} header={{ title: 'Add an exercise' }}>
      <Stack direction="column" gap="3">
        <Text variant="muted">For today only. The plan changes on its own page.</Text>
        <ExercisePicker
          candidates={sortedExercises(
            plan.exercises.filter((entry) => !onToday.includes(entry.id)),
          )}
          creating={create.isPending}
          onClose={onClose}
          onPick={(exercise) => onPick(exercise.id)}
          onCreate={async (input) => {
            const response = await create.mutateAsync(input);
            const made = addedExercise(plan, response.plan);
            if (made) onPick(made.id);
          }}
        />
      </Stack>
    </Dialog>
  );
}
