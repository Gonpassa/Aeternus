import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import type { Exercise, Routine } from '@nee3/shared-types';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { planChip } from '../../utils/planChip.ts';

// One slot of a routine: the exercise's name, its plan chip, a Goes up chip and its note on
// one line. The whole row opens the exercise; in Edit mode it carries remove and the arrows
// instead.
export function RoutineRow({
  routine,
  exercise,
  editing,
  isFirst,
  isLast,
  onRemove,
  onMove,
}: {
  routine: Routine;
  exercise: Exercise;
  editing: boolean;
  isFirst: boolean;
  isLast: boolean;
  onRemove: () => void;
  onMove: (step: -1 | 1) => void;
}) {
  const details = (
    <Stack direction="column" gap="1.5" minW="0" flex="1">
      <Text textStyle="cardTitle" fontWeight="500" color="ink">
        {exercise.name}
      </Text>
      <Stack gap="2" wrap="wrap" align="center">
        <Chip>{planChip(exercise)}</Chip>
        {exercise.goesUpOnItsOwn && <Chip tone="moss">Goes up</Chip>}
      </Stack>
      {exercise.note && (
        <Text textStyle="label" color="muted" truncate>
          {exercise.note}
        </Text>
      )}
    </Stack>
  );

  if (!editing) {
    return (
      <Stack
        asChild
        display="flex"
        alignItems="center"
        gap="3"
        px="4"
        py="3"
        minH="14"
        _hover={{ bg: 'subtle' }}
      >
        <Link
          to="/workouts/exercises/$exerciseId"
          params={{ exerciseId: String(exercise.id) }}
          search={{ routine: routine.id }}
        >
          {details}
        </Link>
      </Stack>
    );
  }
  return (
    <Stack align="center" gap="1.5" px="3" py="3">
      <IconButton
        icon={X}
        size="sm"
        variant="outline"
        color="rust"
        aria-label={`Remove ${exercise.name} from ${routine.name}`}
        onClick={onRemove}
      />
      {details}
      <IconButton
        icon={ArrowUp}
        size="sm"
        variant="outline"
        aria-label={`Move ${exercise.name} up`}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      />
      <IconButton
        icon={ArrowDown}
        size="sm"
        variant="outline"
        aria-label={`Move ${exercise.name} down`}
        disabled={isLast}
        onClick={() => onMove(1)}
      />
    </Stack>
  );
}
