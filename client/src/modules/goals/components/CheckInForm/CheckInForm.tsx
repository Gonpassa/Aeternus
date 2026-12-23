import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { GOAL_DIRECTIONS, type CreateGoalCheckInRequest, type Goal } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { formatTrackerValue } from '../../../../atoms/TrackerValue/TrackerValue.utils.ts';
import {
  ToggleButtonGroup,
  ToggleButtonGroupItem,
} from '../../../../atoms/ToggleButtonGroup/ToggleButtonGroup.tsx';
import { GoalTextField } from '../GoalTextField/GoalTextField.tsx';
import { TrackerFieldInput } from '../TrackerFieldInput/TrackerFieldInput.tsx';
import {
  DIRECTION_LABELS,
  makeCheckInSchema,
  toCheckInRequest,
  type CheckInFormOutput,
  type CheckInFormValues,
} from './CheckInForm.utils.ts';

export interface CheckInFormProps {
  goal: Goal;
  // The user's own day, passed in so the form never reads the clock itself.
  localDate: string;
  onSubmit: (input: CreateGoalCheckInRequest) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
  cancelLabel?: string;
}

// One look at one goal: what happened in the user's own words, the progress field if the goal has one,
// and which way the stretch moved them. Everything is optional but not everything may be
// empty. Saving appends; there is no way back to edit it afterwards, so the form says so
// instead of leaving it to be discovered.
export function CheckInForm({
  goal,
  localDate,
  onSubmit,
  onCancel,
  submitLabel = 'Save check-in',
  cancelLabel = 'Cancel',
}: CheckInFormProps) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CheckInFormValues, unknown, CheckInFormOutput>({
    defaultValues: { note: '', value: null, right: null, direction: '' },
    resolver: zodResolver(makeCheckInSchema(goal.progress)),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const onValid = async (values: CheckInFormOutput) => {
    try {
      await onSubmit(toCheckInRequest(values, localDate));
    } catch {
      // The global toast interceptor has already surfaced it; the form keeps what was typed.
    }
  };

  const { progress } = goal;

  return (
    <Card as="form" onSubmit={handleSubmit(onValid)}>
      <Stack direction="column" gap="4">
        <Heading as="h2" variant="card">
          Check in
        </Heading>
        <GoalTextField
          control={control}
          name="note"
          label="What happened"
          placeholder="A line in your own words"
        />
        {progress && (
          <Controller
            control={control}
            name="value"
            render={({ field: valueField, fieldState }) => (
              <Controller
                control={control}
                name="right"
                render={({ field: rightField }) => (
                  <Stack direction="column" gap="1">
                    <TrackerFieldInput
                      kind={progress.fieldKind}
                      unit={progress.unit}
                      label={
                        progress.kind === 'total'
                          ? `${progress.name}, total so far`
                          : `${progress.name}, now`
                      }
                      value={{ value: valueField.value, right: rightField.value }}
                      invalid={fieldState.invalid}
                      onChange={(next) => {
                        valueField.onChange(next.value);
                        rightField.onChange(next.right);
                      }}
                    />
                    <Text variant="muted">
                      Saved as a reading for today. It is now{' '}
                      {formatTrackerValue(
                        progress.fieldKind === 'pair' ? 'number' : progress.fieldKind,
                        progress.unit,
                        progress.current,
                      )}
                      .
                    </Text>
                    {fieldState.error && (
                      <Text variant="formError" role="alert">
                        {fieldState.error.message}
                      </Text>
                    )}
                  </Stack>
                )}
              />
            )}
          />
        )}
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <Stack direction="column" gap="2">
              <Text textStyle="label">Which way did this stretch move you?</Text>
              <ToggleButtonGroup
                aria-label="Direction"
                value={field.value || null}
                // Choosing the chosen one again clears it, so the mark stays optional.
                onChange={(next) => field.onChange(next === field.value ? '' : next)}
              >
                <Stack gap="2" wrap="wrap">
                  {GOAL_DIRECTIONS.map((direction) => (
                    <ToggleButtonGroupItem key={direction} value={direction}>
                      {DIRECTION_LABELS[direction]}
                    </ToggleButtonGroupItem>
                  ))}
                </Stack>
              </ToggleButtonGroup>
            </Stack>
          )}
        />
        <Text variant="muted">A check-in is kept as you save it. A later one adds to it.</Text>
        <Stack justify="flex-end" gap="3">
          <Button type="button" variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
