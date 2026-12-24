import { X } from 'lucide-react';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { REST_GREEN_SECONDS, formatClock, type ActiveWorkout } from '../../utils/workoutLogic.ts';

// The bar pinned to the bottom: dark while a hold runs, then the rest after a set, counting up
// from the saved time with no end. It turns green at 3:00 for every exercise. It only shows the
// count: nothing rings, vibrates or notifies.
export function RestBar({
  active,
  now,
  holdLabel,
  onClose,
}: {
  active: ActiveWorkout;
  now: number;
  holdLabel: string;
  onClose: () => void;
}) {
  const holding = active.hold !== null;
  if (!holding && !active.rest) return null;
  const since = Date.parse(
    holding ? (active.hold?.startedAt as string) : (active.rest?.since as string),
  );
  const elapsed = Math.max(0, now - since);
  const green = !holding && elapsed >= REST_GREEN_SECONDS * 1000;
  let background = 'primary';
  let state = 'rest';
  if (holding) {
    background = 'ink';
    state = 'hold';
  } else if (green) {
    background = 'accent';
    state = 'rest-done';
  }
  return (
    <Stack
      role="timer"
      aria-label={holding ? 'Hold timer' : 'Rest timer'}
      data-state={state}
      position="fixed"
      bottom="0"
      left="0"
      right="0"
      zIndex="overlay"
      align="center"
      justify="space-between"
      gap="3"
      px="5"
      py="3"
      bg={background}
      color="white"
    >
      <Stack direction="column" gap="0" minW="0">
        <Text as="span" textStyle="label" color="white" truncate>
          {holding ? `Hold · ${holdLabel}` : `Rest · ${active.rest?.label}`}
        </Text>
        <Text as="span" fontSize="2xl" fontWeight="semibold" color="white">
          {formatClock(elapsed)}
        </Text>
      </Stack>
      <IconButton icon={X} aria-label={holding ? 'Cancel hold' : 'End rest'} onClick={onClose} />
    </Stack>
  );
}
