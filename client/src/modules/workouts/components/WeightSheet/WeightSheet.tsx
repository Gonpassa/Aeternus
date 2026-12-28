import { useState } from 'react';
import type { Exercise } from '@nee3/shared-types';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Stepper } from '../../../../atoms/Stepper/Stepper.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';

export const WEIGHT_STEP = 5;
export const WEIGHT_MAX = 2000;

// Today's weight for one lift. It applies to the sets logged after it; sets already logged keep
// theirs. The plan keeps its weight until Finish, which runs the weight rule on the weight lifted last.
export function WeightSheet({
  exercise,
  weight,
  onSave,
  onClose,
}: {
  exercise: Exercise;
  weight: number;
  onSave: (weight: number) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState<number | null>(weight);
  return (
    <Dialog
      open
      onClose={onClose}
      header={{ title: `${exercise.name} weight` }}
      footer={{
        secondary: { label: 'Cancel', variant: 'ghost', onClick: onClose },
        primary: {
          label: 'Save weight',
          disabled: value === null,
          onClick: () => {
            if (value !== null) onSave(value);
          },
        },
      }}
    >
      <Stack direction="column" gap="3">
        <Text variant="muted">
          For the sets you log from now on. Sets already logged keep their weight.
        </Text>
        <Stepper
          aria-label="Weight"
          value={value}
          min={1}
          max={WEIGHT_MAX}
          step={WEIGHT_STEP}
          decimal
          unit={exercise.weightIsEach ? 'lb each' : 'lb'}
          onChange={setValue}
        />
        <Text variant="muted">
          Your plan: {exercise.weight} lb{exercise.weightIsEach ? ' each' : ''}.
        </Text>
      </Stack>
    </Dialog>
  );
}
