import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Tracker, TrackerFieldKind, UpdateTrackerRequest } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { FormField } from '../../../../atoms/FormField/FormField.tsx';
import { FormSelectField } from '../../../../atoms/FormSelectField/FormSelectField.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { PROGRESS_KIND_OPTIONS } from '../GoalForm/GoalForm.utils.ts';
import { TrackerFieldInput } from '../TrackerFieldInput/TrackerFieldInput.tsx';
import {
  toEditValues,
  toTrackerRequest,
  trackerEditSchema,
  type TrackerEditValues,
} from './TrackerEditForm.utils.ts';

export interface TrackerEditFormProps {
  tracker: Tracker;
  onSubmit: (input: UpdateTrackerRequest) => Promise<void>;
  onCancel: () => void;
}

// A saved tracker keeps its field kinds and which field drives progress, so its readings stay
// valid; names, units and the progress start, target and kind can change (ADR 0020).
export function TrackerEditForm({ tracker, onSubmit, onCancel }: TrackerEditFormProps) {
  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<TrackerEditValues>({
    defaultValues: toEditValues(tracker),
    resolver: zodResolver(trackerEditSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });
  const watched = watch('fields');

  return (
    <Stack
      as="form"
      direction="column"
      gap="4"
      aria-label={`Edit ${tracker.name}`}
      onSubmit={handleSubmit(async (values) => {
        try {
          await onSubmit(toTrackerRequest(values));
        } catch {
          // The global toast interceptor has already surfaced it; the form keeps what was typed.
        }
      })}
    >
      <FormField control={control} name="name" label="Tracker name" />
      {tracker.fields.map((field, index) => {
        const current = watched[index];
        const base = `fields.${index}` as const;
        return (
          <Stack key={field.id} direction="column" gap="3" role="group" aria-label={field.name}>
            <Stack gap="3" wrap="wrap">
              <FormField control={control} name={`${base}.name`} label="Field name" />
              {(field.kind === 'number' || field.kind === 'pair') && (
                <FormField control={control} name={`${base}.unit`} label="Unit" />
              )}
            </Stack>
            {current?.drivesProgress && (
              <Stack direction="column" gap="3">
                <FormSelectField
                  control={control}
                  name={`${base}.progressKind`}
                  label="It is"
                  items={PROGRESS_KIND_OPTIONS}
                />
                <Stack gap="4" wrap="wrap">
                  {(['start', 'target'] as const).map((edge) => (
                    <Controller
                      key={edge}
                      control={control}
                      name={`${base}.${edge}`}
                      render={({ field: control_, fieldState }) => (
                        <Stack direction="column" gap="1">
                          <TrackerFieldInput
                            kind={
                              field.kind === 'pair' ? 'number' : (field.kind as TrackerFieldKind)
                            }
                            unit={current.unit.trim() || null}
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
      <Stack justify="flex-end" gap="3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save tracker
        </Button>
      </Stack>
    </Stack>
  );
}
