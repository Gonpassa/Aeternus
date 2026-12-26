import { useState } from 'react';
import type { WorkoutSummaryLine } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';

const repsText = (line: WorkoutSummaryLine): string =>
  line.sets
    .map(({ side, reps }) => {
      const letter = { both: '', left: 'L ', right: 'R ' }[side];
      return `${letter}${reps ?? '-'}`;
    })
    .join('  ');

const outcomeText = (line: WorkoutSummaryLine): string | null => {
  switch (line.outcome) {
    case 'up':
      return `Next time: ${line.nextWeight} lb`;
    case 'kept':
      return `Next time: ${line.weight} lb`;
    case 'lighter':
      return `Three workouts in a row with fewer reps: next time ${line.nextWeight} lb`;
    case 'add-load':
      return 'Every set reached the top: add load next time';
    default:
      return null;
  }
};

// What Finish saves, exercise by exercise, before it ends the workout. A lift that does not go
// up on its own and reached the top asks for its new weight here.
export function FinishSheet({
  lines,
  loading,
  offline,
  failed,
  saving,
  onSave,
  onDiscard,
  onClose,
}: {
  lines: WorkoutSummaryLine[] | undefined;
  loading: boolean;
  offline: boolean;
  failed: boolean;
  saving: boolean;
  onSave: (newWeights: Record<number, number>) => void;
  onDiscard: () => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState<Record<number, string>>({});
  const newWeights: Record<number, number> = Object.fromEntries(
    Object.entries(typed)
      .filter(([, text]) => Number(text) > 0)
      .map(([id, text]) => [Number(id), Number(text)]),
  );
  let body;
  if (offline) {
    body = (
      <Text>
        No signal. Your sets are saved on this phone and are sent when it returns; finish then.
      </Text>
    );
  } else if (failed) {
    body = <Text>The summary could not be loaded. Close this and try Finish again.</Text>;
  } else if (loading || !lines) {
    body = <Text variant="muted">Saving your sets…</Text>;
  } else if (lines.length === 0) {
    body = <Text variant="muted">No sets logged yet.</Text>;
  } else {
    body = (
      <Stack as="ul" direction="column" gap="3" m="0" p="0" listStyleType="none">
        {lines.map((line) => (
          <Stack as="li" key={line.exerciseId} direction="column" gap="1">
            <Stack justify="space-between" gap="3">
              <Text as="span" fontWeight="semibold">
                {line.name}
              </Text>
              <Text as="span" variant="muted">
                {repsText(line)}
              </Text>
            </Stack>
            {outcomeText(line) && <Text variant="muted">{outcomeText(line)}</Text>}
            {line.outcome === 'add-load' && (
              <Input
                aria-label={`New weight for ${line.name} in lb`}
                inputMode="decimal"
                placeholder={`New weight (lb), now ${line.weight}`}
                value={typed[line.exerciseId] ?? ''}
                onChange={(event) => setTyped({ ...typed, [line.exerciseId]: event.target.value })}
              />
            )}
          </Stack>
        ))}
      </Stack>
    );
  }
  return (
    <Dialog
      open
      onClose={onClose}
      header={{ title: 'Finish workout' }}
      footer={{
        secondary: { label: 'Cancel', variant: 'ghost', onClick: onClose },
        primary: {
          label: 'Save workout',
          loading: saving,
          disabled: offline || !lines || lines.length === 0,
          onClick: () => onSave(newWeights),
        },
      }}
    >
      <Stack direction="column" gap="4">
        {body}
        <Button variant="link" alignSelf="flex-start" onClick={onDiscard}>
          Discard this workout
        </Button>
      </Stack>
    </Dialog>
  );
}
