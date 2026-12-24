import { useState } from 'react';
import type { Exercise, ExerciseInput } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { planChip } from '../../utils/planChip.ts';
import { ExerciseForm } from '../ExerciseForm/ExerciseForm.tsx';

// The way into a routine's slot, for adding at the end and for Replace: New exercise first,
// then the library exercises the routine does not hold, A to Z. A pick calls `onPick`; a new
// exercise is made in the form here and handed to `onCreate`.
export function ExercisePicker({
  candidates,
  onPick,
  onCreate,
  creating,
  newIntro,
  newSubmitLabel,
  onClose,
}: {
  candidates: Exercise[];
  onPick: (exercise: Exercise) => void;
  onCreate: (input: ExerciseInput) => Promise<unknown>;
  creating: boolean;
  newIntro?: string;
  newSubmitLabel?: string;
  onClose?: () => void;
}) {
  const [making, setMaking] = useState(false);

  if (making) {
    return (
      <Stack direction="column" gap="3">
        {newIntro && <Text variant="muted">{newIntro}</Text>}
        <ExerciseForm
          pending={creating}
          submitLabel={newSubmitLabel}
          onSubmit={async (input) => {
            await onCreate(input);
            setMaking(false);
          }}
          onCancel={() => setMaking(false)}
        />
      </Stack>
    );
  }
  return (
    <Stack as="ul" direction="column" gap="1" m="0" p="0" listStyleType="none">
      <li>
        <Button
          variant="outline"
          w="100%"
          justifyContent="flex-start"
          onClick={() => setMaking(true)}
        >
          New exercise
        </Button>
      </li>
      {candidates.map((exercise) => (
        <li key={exercise.id}>
          <Button
            variant="ghost"
            w="100%"
            h="auto"
            py="2"
            flexDirection="column"
            alignItems="flex-start"
            gap="1"
            whiteSpace="normal"
            textAlign="left"
            onClick={() => onPick(exercise)}
          >
            <Text as="span" textStyle="cardTitle" color="ink">
              {exercise.name}
            </Text>
            <Text as="span" textStyle="label" color="muted">
              {planChip(exercise)}
            </Text>
          </Button>
        </li>
      ))}
      {onClose && (
        <li>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </li>
      )}
    </Stack>
  );
}
