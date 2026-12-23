import { Controller, useFieldArray, useWatch, type Control } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import type { TrackerFieldKind } from '@nee3/shared-types';
import { Button } from '../../../../../atoms/Button/Button.tsx';
import { Checkbox } from '../../../../../atoms/Checkbox/Checkbox.tsx';
import { FormField } from '../../../../../atoms/FormField/FormField.tsx';
import { FormSelectField } from '../../../../../atoms/FormSelectField/FormSelectField.tsx';
import { IconButton } from '../../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { SubCard } from '../../../../../atoms/SubCard/SubCard.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { TrackerFieldInput } from '../../TrackerFieldInput/TrackerFieldInput.tsx';
import {
  FIELD_KIND_OPTIONS,
  PROGRESS_KIND_OPTIONS,
  blankFieldValues,
  type GoalFormOutput,
  type GoalFormValues,
} from '../GoalForm.utils.ts';

export interface TrackerDraftProps {
  control: Control<GoalFormValues, unknown, GoalFormOutput>;
  index: number;
  // True when the goal already has a field driving progress, so a new one cannot.
  progressTaken: boolean;
  onRemove: () => void;
  onDrivesProgress: (fieldIndex: number, on: boolean) => void;
}

// A tracker still being described: its name and fields, and which field, if any, drives the
// goal's progress. The field's kind picks how its start and target are entered.
export function TrackerDraft({
  control,
  index,
  progressTaken,
  onRemove,
  onDrivesProgress,
}: TrackerDraftProps) {
  const { fields, append, remove } = useFieldArray({ control, name: `trackers.${index}.fields` });
  const watched = useWatch({ control, name: `trackers.${index}.fields` });

  return (
    <SubCard>
      <Stack direction="column" gap="4" role="group" aria-label={`Tracker ${index + 1}`}>
        <Stack align="flex-end" gap="3">
          <Stack direction="column" flex="1">
            <FormField
              control={control}
              name={`trackers.${index}.name`}
              label="Tracker name"
              placeholder="Hip rotation"
            />
          </Stack>
          <IconButton
            icon={X}
            variant="ghost"
            aria-label={`Remove tracker ${index + 1}`}
            onClick={onRemove}
          />
        </Stack>
        {fields.map((field, fieldIndex) => {
          const current = watched?.[fieldIndex];
          const kind = (current?.kind ?? 'number') as TrackerFieldKind;
          const base = `trackers.${index}.fields.${fieldIndex}` as const;
          const progressKind = kind === 'pair' ? 'number' : kind;
          return (
            <Stack
              key={field.id}
              direction="column"
              gap="3"
              role="group"
              aria-label={`Field ${fieldIndex + 1}`}
            >
              <Stack gap="3" wrap="wrap" align="flex-end">
                <Stack direction="column" flex="2" minW="40">
                  <FormField
                    control={control}
                    name={`${base}.name`}
                    label="Field name"
                    placeholder="Internal rotation"
                  />
                </Stack>
                <Stack direction="column" flex="2" minW="40">
                  <FormSelectField
                    control={control}
                    name={`${base}.kind`}
                    label="Field kind"
                    items={FIELD_KIND_OPTIONS}
                  />
                </Stack>
                {(kind === 'number' || kind === 'pair') && (
                  <Stack direction="column" flex="1" minW="24">
                    <FormField
                      control={control}
                      name={`${base}.unit`}
                      label="Unit"
                      placeholder="km"
                    />
                  </Stack>
                )}
                {fields.length > 1 && (
                  <IconButton
                    icon={X}
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove field ${fieldIndex + 1}`}
                    onClick={() => remove(fieldIndex)}
                  />
                )}
              </Stack>
              <Checkbox
                checked={current?.drivesProgress ?? false}
                disabled={progressTaken && !current?.drivesProgress}
                onChange={(on) => onDrivesProgress(fieldIndex, on)}
              >
                This field drives the goal&apos;s progress
              </Checkbox>
              {current?.drivesProgress && (
                <Stack direction="column" gap="3">
                  <FormSelectField
                    control={control}
                    name={`${base}.progressKind`}
                    label="It is"
                    items={PROGRESS_KIND_OPTIONS}
                  />
                  {kind === 'pair' && (
                    <Text variant="muted">
                      The side farther from the target counts, so both sides must reach it.
                    </Text>
                  )}
                  <Stack gap="4" wrap="wrap">
                    {(['start', 'target'] as const).map((edge) => (
                      <Controller
                        key={edge}
                        control={control}
                        name={`${base}.${edge}`}
                        render={({ field: control_, fieldState }) => (
                          <Stack direction="column" gap="1">
                            <TrackerFieldInput
                              kind={progressKind}
                              unit={current.unit || null}
                              label={edge === 'start' ? 'Starting at' : 'Aiming for'}
                              value={{ value: control_.value, right: null }}
                              invalid={fieldState.invalid}
                              onChange={(next) => control_.onChange(next.value)}
                            />
                            {fieldState.error && (
                              <Text variant="formError" role="alert">
                                {fieldState.error.message}
                              </Text>
                            )}
                          </Stack>
                        )}
                      />
                    ))}
                  </Stack>
                </Stack>
              )}
            </Stack>
          );
        })}
        <Button
          type="button"
          variant="ghost"
          alignSelf="flex-start"
          onClick={() => append(blankFieldValues())}
        >
          <Plus size={16} aria-hidden="true" /> Add field
        </Button>
      </Stack>
    </SubCard>
  );
}
