import { useState } from 'react';
import type { Exercise } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateExercise } from '../../api/workoutHooks.ts';
import { summarizeExercise } from '../../utils/exerciseSummary.ts';
import { ExerciseForm } from '../ExerciseForm/ExerciseForm.tsx';

// Every other exercise in the library, each with its own last weight. A swap is for today
// only; the plan page makes lasting changes.
export function SwapSheet({
  current,
  library,
  onPick,
  onClose,
}: {
  current: Exercise;
  library: Exercise[];
  onPick: (exerciseId: number) => void;
  onClose: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const create = useCreateExercise();
  const options = library.filter((entry) => entry.id !== current.id);
  return (
    <Dialog open onClose={onClose} header={{ title: `Swap ${current.name}` }}>
      <Stack direction="column" gap="3">
        <Text variant="muted">For today only. The plan changes on its own page.</Text>
        {adding ? (
          <ExerciseForm
            pending={create.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              const response = await create.mutateAsync(input);
              const made = response.plan.exercises.find(
                (entry) => entry.name === input.name.trim(),
              );
              if (made) onPick(made.id);
            }}
          />
        ) : (
          <>
            {options.length === 0 && (
              <Text variant="muted">No other exercise in your library yet.</Text>
            )}
            {options.map((entry) => (
              <Button
                key={entry.id}
                variant="outline"
                justifyContent="space-between"
                onClick={() => onPick(entry.id)}
              >
                <span>{entry.name}</span>
                <Text as="span" variant="muted">
                  {summarizeExercise(entry)}
                </Text>
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setAdding(true)}>
              New exercise
            </Button>
          </>
        )}
      </Stack>
    </Dialog>
  );
}
