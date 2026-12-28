import { Button } from '../../../../atoms/Button/Button.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';

export type SetCircleState = 'empty' | 'full' | 'fewer' | 'holding';

// One set, or one half of a one-side set. Green and filled is a set in its range, a green ring
// is fewer reps than the range, and a hold in progress shows the seconds so far.
export function SetCircle({
  state,
  text,
  side,
  weight,
  label,
  onTap,
}: {
  state: SetCircleState;
  text: string;
  side?: 'L' | 'R';
  // Shown under the circle for a set done at a weight other than the plan's.
  weight?: number;
  label: string;
  onTap: () => void;
}) {
  const filled = state === 'full';
  const tone = { empty: 'line', full: 'accent', fewer: 'accent', holding: 'primary' }[state];
  return (
    <Stack direction="column" align="center" gap="0.5">
      <Button
        type="button"
        variant="outline"
        aria-label={label}
        onClick={onTap}
        w="12"
        h="12"
        minW="12"
        p="0"
        borderRadius="full"
        borderWidth="2px"
        borderColor={tone}
        bg={state === 'full' || state === 'holding' ? tone : 'surface'}
        color={filled || state === 'holding' ? 'white' : 'ink'}
        fontSize="md"
        fontWeight="semibold"
      >
        {text}
      </Button>
      {(side || weight !== undefined) && (
        <Text as="span" aria-hidden="true" textStyle="label" color="muted" fontSize="11px">
          {[side, weight].filter((part) => part !== undefined).join(' · ')}
        </Text>
      )}
    </Stack>
  );
}
