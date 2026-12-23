import { useFieldArray, useForm } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CreateGoalRequest, Goal } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { FormField } from '../../../../atoms/FormField/FormField.tsx';
import { FormSelectField } from '../../../../atoms/FormSelectField/FormSelectField.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { GoalTextField } from '../GoalTextField/GoalTextField.tsx';
import { TrackerDraft } from './TrackerDraft/TrackerDraft.tsx';
import {
  blankGoalValues,
  blankTrackerValues,
  goalSchema,
  toGoalFormValues,
  toGoalRequest,
  yearOptions,
  type GoalFormOutput,
  type GoalFormValues,
} from './GoalForm.utils.ts';

export interface GoalFormProps {
  onSubmit: (input: Omit<CreateGoalRequest, 'milestones'>) => Promise<void>;
  onDiscard?: () => void;
  // A goal to correct rather than a goal to set. Milestones are added on the goal's page,
  // where they are ticked, so the form never asks for them.
  goal?: Goal;
  thisYear: number;
  // The year a new goal starts on, when it is not thisYear.
  defaultYear?: number;
  submitLabel?: string;
}

// What a goal is made of, in the order it is best thought about: what it is, why it
// matters, when, what to track, and a quote to come back to. Only the title is
// required - a goal with just a title is a complete goal.
export function GoalForm({
  onSubmit,
  onDiscard,
  goal,
  thisYear,
  defaultYear,
  submitLabel = 'Set goal',
}: GoalFormProps) {
  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<GoalFormValues, unknown, GoalFormOutput>({
    defaultValues: goal ? toGoalFormValues(goal) : blankGoalValues(defaultYear ?? thisYear),
    resolver: zodResolver(goalSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const trackers = useFieldArray({ control, name: 'trackers' });

  // One field at most drives a goal's progress, so ticking one clears the rest.
  const setDrivesProgress = (trackerIndex: number, fieldIndex: number, on: boolean) => {
    getValues('trackers').forEach((tracker, ti) =>
      tracker.fields.forEach((_, fi) =>
        setValue(
          `trackers.${ti}.fields.${fi}.drivesProgress`,
          on && ti === trackerIndex && fi === fieldIndex,
        ),
      ),
    );
  };

  const onValid = async (values: GoalFormOutput) => {
    try {
      await onSubmit(toGoalRequest(values));
    } catch {
      // Not field-attributable: the global toast interceptor in api/client.ts has already
      // surfaced the failure, and the form keeps what was typed.
    }
  };

  return (
    <Card as="form" onSubmit={handleSubmit(onValid)} maxW="2xl">
      <Stack direction="column" gap="4">
        <FormField
          control={control}
          name="title"
          label="Goal"
          placeholder="What will you reach? Run a marathon"
        />
        <GoalTextField
          control={control}
          name="why"
          label="Why it matters to you"
          placeholder="Optional. A sentence or two, in your words."
        />

        <Stack gap="3" wrap="wrap">
          <Stack direction="column" flex="1" minW="40">
            <FormSelectField
              control={control}
              name="year"
              label="Year"
              items={yearOptions(thisYear, goal?.year)}
            />
          </Stack>
          <Stack direction="column" flex="1" minW="40">
            <FormField control={control} name="targetDate" label="Target date" type="date" />
          </Stack>
        </Stack>
        <FormField
          control={control}
          name="targetName"
          label="What to call that day"
          placeholder="Optional. Race day"
        />

        <Heading as="h2" variant="card">
          Trackers
        </Heading>
        <Text variant="muted">
          Optional. A tracker is a card of fields you take readings of on the goal&apos;s page, like
          left and right hip rotation. One field can drive the progress; leave it off and milestones
          alone carry it.
          {goal && " Readings are added on this goal's page."}
        </Text>
        {trackers.fields.map((tracker, index) => (
          <TrackerDraft
            key={tracker.id}
            control={control}
            index={index}
            progressTaken={goal?.progress != null}
            onRemove={() => trackers.remove(index)}
            onDrivesProgress={(fieldIndex, on) => setDrivesProgress(index, fieldIndex, on)}
          />
        ))}
        {errors.trackers?.root?.message && (
          <Text variant="formError" role="alert">
            {errors.trackers.root.message}
          </Text>
        )}
        <Button
          type="button"
          variant="outline"
          alignSelf="flex-start"
          onClick={() => trackers.append(blankTrackerValues())}
        >
          <Plus size={16} aria-hidden="true" /> Add tracker
        </Button>

        <Heading as="h2" variant="card">
          A quote to keep you going
        </Heading>
        <Text variant="muted">
          Optional. Words that remind you why this goal matters, for the days you need them.
        </Text>
        <GoalTextField control={control} name="quote" label="Quote" rows={2} />

        <Stack justify="flex-end" gap="3" mt="2">
          {onDiscard && (
            <Button type="button" variant="ghost" onClick={onDiscard}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
