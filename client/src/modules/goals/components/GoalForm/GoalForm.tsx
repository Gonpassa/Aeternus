import { useForm } from 'react-hook-form';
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
import {
  MEASURE_KIND_OPTIONS,
  blankGoalValues,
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
  submitLabel?: string;
}

// What a goal is made of, in the order the plan wants it thought about: what it is, why it
// matters, when, how progress shows, and what to do when it gets hard. Only the title is
// required - a goal with just a title is a complete goal.
export function GoalForm({
  onSubmit,
  onDiscard,
  goal,
  thisYear,
  submitLabel = 'Set goal',
}: GoalFormProps) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<GoalFormValues, unknown, GoalFormOutput>({
    defaultValues: goal ? toGoalFormValues(goal) : blankGoalValues(thisYear),
    resolver: zodResolver(goalSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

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
          One number to watch
        </Heading>
        <Text variant="muted">
          Optional. Leave it empty and milestones alone carry the progress.
        </Text>
        <Stack gap="3" wrap="wrap">
          <Stack direction="column" flex="2" minW="40">
            <FormField
              control={control}
              name="measureName"
              label="Name"
              placeholder="Longest run"
            />
          </Stack>
          <Stack direction="column" flex="1" minW="24">
            <FormField control={control} name="measureUnit" label="Unit" placeholder="km" />
          </Stack>
        </Stack>
        <FormSelectField
          control={control}
          name="measureKind"
          label="It is"
          items={MEASURE_KIND_OPTIONS}
        />
        <Stack gap="3" wrap="wrap">
          <Stack direction="column" flex="1" minW="32">
            <FormField
              control={control}
              name="measureStart"
              label="Starting at"
              inputMode="decimal"
            />
          </Stack>
          <Stack direction="column" flex="1" minW="32">
            <FormField
              control={control}
              name="measureTarget"
              label="Aiming for"
              inputMode="decimal"
            />
          </Stack>
        </Stack>

        <Heading as="h2" variant="card">
          When it gets hard
        </Heading>
        <Text variant="muted">
          Optional. Name the obstacle first, then what you will do about it.
        </Text>
        <FormField
          control={control}
          name="planIf"
          label="If"
          placeholder="it rains on a long-run day"
        />
        <FormField
          control={control}
          name="planThen"
          label="Then I will"
          placeholder="run the treadmill instead"
        />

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
