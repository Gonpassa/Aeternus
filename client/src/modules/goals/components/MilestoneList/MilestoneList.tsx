import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Checkbox } from '../../../../atoms/Checkbox/Checkbox.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateMilestone, useDeleteMilestone, useUpdateMilestone } from '../../api/goalHooks.ts';
import { formatDate } from '../../utils/goalDates.ts';

// Ticking a milestone writes at once, with no save step: it is a fact the moment it is true.
// An ended goal keeps its milestones as they were left, so it offers no way to change them.
export function MilestoneList({ goal }: { goal: GoalWithMilestones }) {
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const create = useCreateMilestone(goal.id);
  const update = useUpdateMilestone(goal.id);
  const remove = useDeleteMilestone(goal.id);
  const editable = goal.status === 'active';

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    try {
      await create.mutateAsync({ title: trimmed, targetDate: targetDate || null });
      setTitle('');
      setTargetDate('');
    } catch {
      // The global toast interceptor has already surfaced it; the typed title stays.
    }
  };

  return (
    <Stack direction="column" gap="3">
      {goal.milestones.length === 0 && <Text variant="muted">No milestones yet.</Text>}
      <Stack as="ul" direction="column" gap="2" m="0" p="0">
        {goal.milestones.map((milestone) => (
          <Stack as="li" key={milestone.id} align="center" gap="3" listStyleType="none">
            <Stack align="center" gap="3" flex="1">
              <Checkbox
                checked={milestone.doneAt !== null}
                disabled={!editable || update.isPending}
                onChange={(done) => update.mutate({ id: milestone.id, done })}
              >
                <Text
                  as="span"
                  textDecoration={milestone.doneAt ? 'line-through' : 'none'}
                  color={milestone.doneAt ? 'muted' : 'ink'}
                >
                  {milestone.title}
                </Text>
              </Checkbox>
              {milestone.targetDate && (
                <Text as="span" textStyle="label" color="muted">
                  {formatDate(milestone.targetDate)}
                </Text>
              )}
            </Stack>
            {editable && (
              <IconButton
                icon={X}
                size="xs"
                variant="ghost"
                aria-label={`Remove ${milestone.title}`}
                onClick={() => remove.mutate(milestone.id)}
              />
            )}
          </Stack>
        ))}
      </Stack>
      {editable && (
        <Stack as="form" gap="2" onSubmit={add}>
          <Input
            aria-label="New milestone"
            placeholder="Add a milestone"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Input
            type="date"
            aria-label="Milestone date (optional)"
            value={targetDate}
            onChange={(event) => setTargetDate(event.target.value)}
          />
          <Button type="submit" variant="outline" loading={create.isPending}>
            Add
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
