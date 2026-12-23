import { Minus, Plus } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton.tsx';
import { Stack } from '../Stack/Stack.tsx';
import { Text } from '../Text/Text.tsx';

export interface TrackerCountInputProps {
  // A whole number, never below zero. It arrives through props so whatever owns it can also
  // change it, such as a tap on a screen that is counting reps.
  value: number;
  onChange: (value: number) => void;
  'aria-label': string;
}

// A count stepped up or down one at a time.
export function TrackerCountInput({
  value,
  onChange,
  'aria-label': label,
}: TrackerCountInputProps) {
  return (
    <Stack align="center" gap="3" role="group" aria-label={label}>
      <IconButton
        icon={Minus}
        variant="outline"
        aria-label={`${label}, one less`}
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
      />
      <Text textStyle="label" minW="8" textAlign="center" aria-live="polite">
        {value}
      </Text>
      <IconButton
        icon={Plus}
        variant="outline"
        aria-label={`${label}, one more`}
        onClick={() => onChange(value + 1)}
      />
    </Stack>
  );
}
