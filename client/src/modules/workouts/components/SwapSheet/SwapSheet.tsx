import type { Exercise, WorkoutPlan } from '@nee3/shared-types';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateExercise } from '../../api/workoutHooks.ts';
import { addedExercise, sortedExercises } from '../../utils/planUsage.ts';
import { ExercisePicker } from '../ExercisePicker/ExercisePicker.tsx';

// The plan page's picker, listing every other library exercise A to Z, each with its plan chip.
// A swap is for today only; the plan page makes lasting changes.
export function SwapSheet({
  current,
  plan,
  onPick,
  onClose,
}: {
  current: Exercise;
  plan: WorkoutPlan;
  onPick: (exerciseId: number) => void;
  onClose: () => void;
}) {
  const create = useCreateExercise();
  return (
    <Dialog open onClose={onClose} header={{ title: `Swap ${current.name}` }}>
      <Stack direction="column" gap="3">
        <Text variant="muted">For today only. The plan changes on its own page.</Text>
        <ExercisePicker
          candidates={sortedExercises(plan.exercises.filter((entry) => entry.id !== current.id))}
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
