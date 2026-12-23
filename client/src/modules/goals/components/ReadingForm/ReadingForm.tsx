import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CreateReadingRequest, TrackerFieldKind, Tracker } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { FormField } from '../../../../atoms/FormField/FormField.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { TrackerFieldInput } from '../TrackerFieldInput/TrackerFieldInput.tsx';
import {
  blankReadingValues,
  readingSchema,
  toReadingRequest,
  type ReadingFormValues,
} from './ReadingForm.utils.ts';

export interface ReadingFormProps {
  tracker: Tracker;
  // The user's own day, passed in so the form never reads the clock itself.
  localDate: string;
  onSubmit: (input: CreateReadingRequest) => Promise<void>;
  onCancel: () => void;
}

// A reading is a date and a value for the fields it has one for. Saving appends it; a mistaken
// one is deleted afterwards, not corrected (ADR 0020).
export function ReadingForm({ tracker, localDate, onSubmit, onCancel }: ReadingFormProps) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<ReadingFormValues>({
    defaultValues: blankReadingValues(tracker, localDate),
    resolver: zodResolver(readingSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });
  const rootMessage = errors.fields?.root?.message ?? errors.fields?.message;

  return (
    <Stack
      as="form"
      direction="column"
      gap="4"
      aria-label={`Add a reading to ${tracker.name}`}
      onSubmit={handleSubmit(async (values) => {
        try {
          await onSubmit(toReadingRequest(values));
        } catch {
          // The global toast interceptor has already surfaced it; the form keeps what was typed.
        }
      })}
    >
      <FormField control={control} name="date" label="Date" type="date" />
      {tracker.fields.map((field, index) => (
        <Controller
          key={field.id}
          control={control}
          name={`fields.${index}`}
          render={({ field: control_, fieldState }) => (
            <Stack direction="column" gap="1">
              <TrackerFieldInput
                kind={field.kind as TrackerFieldKind}
                unit={field.unit}
                label={field.name}
                value={{ value: control_.value.value, right: control_.value.right }}
                invalid={fieldState.invalid || Boolean(errors.fields?.[index]?.right)}
                onChange={(next) => control_.onChange({ ...control_.value, ...next })}
              />
              {errors.fields?.[index]?.right && (
                <Text variant="formError" role="alert">
                  {errors.fields[index]?.right?.message}
                </Text>
              )}
            </Stack>
          )}
        />
      ))}
      {rootMessage && (
        <Text variant="formError" role="alert">
          {rootMessage}
        </Text>
      )}
      <Stack justify="flex-end" gap="3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save reading
        </Button>
      </Stack>
    </Stack>
  );
}
