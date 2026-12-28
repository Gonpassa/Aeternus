import { useState } from 'react';
import type { Exercise } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Stepper } from '../../../../atoms/Stepper/Stepper.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { rangeText } from '../../utils/planChip.ts';
import { WEIGHT_MAX, WEIGHT_STEP } from '../WeightSheet/WeightSheet.tsx';

// One set's reps (seconds for a hold) and, on a weight and reps lift, the weight for this set
// only. Clear set empties it.
export function SetSheet({
  exercise,
  title,
  reps,
  weight,
  logged,
  onSave,
  onClear,
  onClose,
}: {
  exercise: Exercise;
  title: string;
  reps: number;
  weight: number | null;
  logged: boolean;
  onSave: (reps: number, weight: number | null) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [repsValue, setRepsValue] = useState<number | null>(reps);
  const [weightValue, setWeightValue] = useState<number | null>(weight);
  const hold = exercise.kind === 'hold';
  const lifts = exercise.kind === 'weight and reps';
  const valid = repsValue !== null && (!lifts || weightValue !== null);
  return (
    <Dialog
      open
      onClose={onClose}
      header={{ title }}
      footer={{
        secondary: { label: 'Cancel', variant: 'ghost', onClick: onClose },
        primary: {
          label: 'Save set',
          disabled: !valid,
          onClick: () => {
            if (repsValue !== null) onSave(repsValue, lifts ? weightValue : weight);
          },
        },
      }}
    >
      <Stack direction="column" gap="4">
        <Stack direction="column" gap="1.5">
          <Text textStyle="label">
            {hold ? 'Seconds' : 'Reps'}
            <Text as="span" variant="muted">
              {' '}
              · range {rangeText(exercise.range)}
            </Text>
          </Text>
          <Stepper
            aria-label={hold ? 'Seconds' : 'Reps'}
            value={repsValue}
            min={1}
            max={999}
            onChange={setRepsValue}
          />
        </Stack>
        {lifts && (
          <Stack direction="column" gap="1.5">
            <Text textStyle="label">Weight for this set</Text>
            <Stepper
              aria-label="Set weight"
              value={weightValue}
              min={1}
              max={WEIGHT_MAX}
              step={WEIGHT_STEP}
              decimal
              unit={exercise.weightIsEach ? 'lb each' : 'lb'}
              onChange={setWeightValue}
            />
          </Stack>
        )}
        {logged && (
          <Button variant="link" alignSelf="flex-start" onClick={onClear}>
            Clear set
          </Button>
        )}
      </Stack>
    </Dialog>
  );
}
