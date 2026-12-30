import type { MuscleArea } from '@nee3/shared-types';
import { ChipButton } from '../../../../atoms/ChipButton/ChipButton.tsx';
import { Dot } from '../../../../atoms/Dot/Dot.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { nameOf, type MuscleRow } from '../../utils/muscles.ts';

export interface MuscleListsProps {
  rows: MuscleRow[];
  // The chip with the keyboard focus (or the mouse over it); the figure labels that muscle.
  onFocusMuscle?: (id: MuscleArea | null) => void;
  onPressMuscle?: (id: MuscleArea) => void;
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
              {row.ids.map((id) => {
                const state = row.stateOf?.(id) ?? row.state;
                return (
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
                      color={`muscle.${state}`}
                      border="1px solid"
                      borderColor={`muscle.${state}Line`}
                    />
                    {nameOf(id)}
                  </ChipButton>
                );
              })}
            </Stack>
          )}
        </div>
      ))}
    </Stack>
  );
}
