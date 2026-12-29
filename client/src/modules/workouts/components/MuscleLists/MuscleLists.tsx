import { MUSCLES, type MuscleId } from '@nee3/shared-types';
import { ChipButton } from '../../../../atoms/ChipButton/ChipButton.tsx';
import { Dot } from '../../../../atoms/Dot/Dot.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import type { MuscleRow } from '../../utils/muscles.ts';

const nameOf = (id: MuscleId): string => MUSCLES.find((muscle) => muscle.id === id)?.name ?? id;

export interface MuscleListsProps {
  rows: MuscleRow[];
  // The chip with the keyboard focus (or the mouse over it); the figure labels that muscle.
  onFocusMuscle?: (id: MuscleId | null) => void;
  onPressMuscle?: (id: MuscleId) => void;
}

// Muscles as chips in labelled rows, each with the colour it has on the figure. The chips
// are buttons, so the keyboard reaches every muscle the figure draws.
export function MuscleLists({ rows, onFocusMuscle, onPressMuscle }: MuscleListsProps) {
  return (
    <Stack direction="column" gap="3">
      {rows.map((row) => (
        <div key={row.label} role="group" aria-label={row.label}>
          <Text variant="eyebrow" mb="1.5">
            {row.label}
          </Text>
          {row.ids.length === 0 ? (
            <Text variant="muted" textStyle="label">
              {row.empty ?? 'None'}
            </Text>
          ) : (
            <Stack wrap="wrap" gap="1.5">
              {row.ids.map((id) => (
                <ChipButton
                  key={id}
                  gap="1.5"
                  color="ink"
                  onFocus={() => onFocusMuscle?.(id)}
                  onBlur={() => onFocusMuscle?.(null)}
                  onMouseEnter={() => onFocusMuscle?.(id)}
                  onMouseLeave={() => onFocusMuscle?.(null)}
                  onClick={() => onPressMuscle?.(id)}
                >
                  <Dot
                    size="2.5"
                    color={`muscle.${row.state}`}
                    border="1px solid"
                    borderColor={`muscle.${row.state}Line`}
                  />
                  {nameOf(id)}
                </ChipButton>
              ))}
            </Stack>
          )}
        </div>
      ))}
    </Stack>
  );
}
