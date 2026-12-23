import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { CloseGoalRequest } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { GoalTextField } from '../GoalTextField/GoalTextField.tsx';

const closeSchema = z.object({ note: z.string().trim().min(1, 'Leave a note for the record.') });

type CloseValues = z.input<typeof closeSchema>;

const COPY = {
  achieved: {
    heading: 'Mark as achieved',
    label: 'How did it go?',
    submit: 'Mark achieved',
  },
  let_go: {
    heading: 'Let this goal go',
    label: 'Why are you letting it go?',
    submit: 'Let go',
  },
} as const;

// Both endings take a note, because the note is what the Goals page keeps of how it ended.
// Letting go is a decision rather than a failure, and the copy says so once.
export function CloseGoalForm({
  status,
  onSubmit,
  onCancel,
}: {
  status: CloseGoalRequest['status'];
  onSubmit: (note: string) => Promise<void>;
  onCancel: () => void;
}) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CloseValues, unknown, z.output<typeof closeSchema>>({
    defaultValues: { note: '' },
    resolver: zodResolver(closeSchema),
  });
  const copy = COPY[status];

  return (
    <Card
      as="form"
      onSubmit={handleSubmit(async ({ note }) => {
        try {
          await onSubmit(note);
        } catch {
          // The global toast interceptor has already surfaced it.
        }
      })}
    >
      <Stack direction="column" gap="4">
        <Heading as="h2" variant="card">
          {copy.heading}
        </Heading>
        {status === 'let_go' && (
          <Text variant="muted">
            Letting go is a choice, not a failure. The goal stays on your Goals page with your note.
          </Text>
        )}
        <GoalTextField control={control} name="note" label={copy.label} />
        <Stack justify="flex-end" gap="3">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {copy.submit}
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
