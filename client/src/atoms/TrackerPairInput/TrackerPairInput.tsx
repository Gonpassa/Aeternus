import { Stack } from '../Stack/Stack.tsx';
import { Text } from '../Text/Text.tsx';
import { TrackerNumberInput } from '../TrackerNumberInput/TrackerNumberInput.tsx';

export interface PairValue {
  left: number | null;
  right: number | null;
}

export interface TrackerPairInputProps {
  value: PairValue;
  onChange: (value: PairValue) => void;
  unit?: string | null;
  // Names the field for assistive tech: "Internal rotation" reads as "Internal rotation, left".
  'aria-label': string;
  invalid?: boolean;
}

// One value per side with a single unit, the left one first.
export function TrackerPairInput({
  value,
  onChange,
  unit = null,
  'aria-label': label,
  invalid,
}: TrackerPairInputProps) {
  return (
    <Stack align="center" gap="3" wrap="wrap" role="group" aria-label={label}>
      <Stack align="center" gap="2">
        <Text textStyle="label">L</Text>
        <TrackerNumberInput
          aria-label={`${label}, left`}
          value={value.left}
          invalid={invalid}
          onChange={(left) => onChange({ ...value, left })}
        />
      </Stack>
      <Stack align="center" gap="2">
        <Text textStyle="label">R</Text>
        <TrackerNumberInput
          aria-label={`${label}, right`}
          value={value.right}
          invalid={invalid}
          unit={unit}
          onChange={(right) => onChange({ ...value, right })}
        />
      </Stack>
    </Stack>
  );
}
