import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { GoalDetail, Tracker } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Grid } from '../../../../atoms/Grid/Grid.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { TrackerValue } from '../../../../atoms/TrackerValue/TrackerValue.tsx';
import {
  useCreateReading,
  useDeleteReading,
  useDeleteTracker,
  useUpdateTracker,
} from '../../api/goalHooks.ts';
import { formatDate } from '../../utils/goalDates.ts';
import { describeField } from './TrackerSection.utils.ts';
import { ReadingForm } from '../ReadingForm/ReadingForm.tsx';
import { TrackerEditForm } from '../TrackerEditForm/TrackerEditForm.tsx';

export interface TrackerSectionProps {
  goal: GoalDetail;
  tracker: Tracker;
  localDate: string;
}

// One tracker of a goal: its readings, newest first, and the way to add one. An ended goal
// keeps its readings as they were left and offers no way to change them.
export function TrackerSection({ goal, tracker, localDate }: TrackerSectionProps) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const create = useCreateReading(goal.id, tracker.id);
  const remove = useDeleteReading(goal.id, tracker.id);
  const removeTracker = useDeleteTracker(goal.id);
  const update = useUpdateTracker(goal.id, tracker.id);
  const editable = goal.status === 'active';
  const columns = `minmax(7rem, auto) repeat(${tracker.fields.length}, minmax(0, 1fr)) ${editable ? '2.5rem' : ''}`;

  return (
    <Stack direction="column" gap="3" role="group" aria-label={tracker.name}>
      <Stack align="center" justify="space-between" gap="3" wrap="wrap">
        <Heading as="h3" variant="card">
          {tracker.name}
        </Heading>
        {editable && !adding && !editing && (
          <Stack gap="2">
            <Button variant="outline" onClick={() => setAdding(true)}>
              Add reading
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              Edit tracker
            </Button>
            {confirmingRemove ? (
              <Button
                variant="ghost"
                loading={removeTracker.isPending}
                onClick={() => removeTracker.mutate(tracker.id)}
              >
                Remove with {tracker.readings.length}{' '}
                {tracker.readings.length === 1 ? 'reading' : 'readings'}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmingRemove(true)}>
                Remove tracker
              </Button>
            )}
          </Stack>
        )}
      </Stack>
      <Stack direction="column" gap="0.5" as="ul" listStyleType="none" m="0" p="0">
        {tracker.fields.map((field) => (
          <Text as="li" key={field.id} textStyle="label" color="muted">
            {describeField(field)}
          </Text>
        ))}
      </Stack>
      {editing && (
        <TrackerEditForm
          tracker={tracker}
          onCancel={() => setEditing(false)}
          onSubmit={async (input) => {
            await update.mutateAsync(input);
            setEditing(false);
          }}
        />
      )}
      {adding && (
        <ReadingForm
          tracker={tracker}
          localDate={localDate}
          onCancel={() => setAdding(false)}
          onSubmit={async (input) => {
            await create.mutateAsync(input);
            setAdding(false);
          }}
        />
      )}
      {tracker.readings.length === 0 ? (
        <Text variant="muted">No readings yet.</Text>
      ) : (
        <Stack direction="column" gap="1" role="table" aria-label={`${tracker.name} readings`}>
          <Grid role="row" templateColumns={columns} gap="3" alignItems="center">
            <Text role="columnheader" textStyle="label" color="muted">
              Date
            </Text>
            {tracker.fields.map((field) => (
              <Text key={field.id} role="columnheader" textStyle="label" color="muted">
                {field.name}
              </Text>
            ))}
            {editable && <span />}
          </Grid>
          {tracker.readings.map((reading) => (
            <Grid key={reading.id} role="row" templateColumns={columns} gap="3" alignItems="center">
              <Text role="cell">{formatDate(reading.localDate)}</Text>
              {tracker.fields.map((field) => {
                const entry = reading.values.find((value) => value.fieldId === field.id);
                return (
                  <TrackerValue
                    key={field.id}
                    role="cell"
                    kind={field.kind}
                    unit={field.unit}
                    value={entry?.value ?? null}
                    rightValue={entry?.right}
                  />
                );
              })}
              {editable && (
                <IconButton
                  icon={Trash2}
                  size="xs"
                  variant="ghost"
                  aria-label={`Delete the reading from ${formatDate(reading.localDate)}`}
                  onClick={() => remove.mutate(reading.id)}
                />
              )}
            </Grid>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
