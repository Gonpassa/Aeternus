import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton.tsx';
import { Input } from '../Input/Input.tsx';
import { Stack } from '../Stack/Stack.tsx';

export interface TrackerCountInputProps {
  // A whole number, never below zero, or null while nothing is entered. It arrives through
  // props so whatever owns it can also change it, such as a tap on a screen counting reps.
  value: number | null;
  onChange: (value: number | null) => void;
  'aria-label': string;
  invalid?: boolean;
}

const parse = (text: string): number | null => {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
};

// A count that can be typed or stepped one at a time. The typed text is kept apart from the
// value, so an empty box reads as no value instead of zero.
export function TrackerCountInput({
  value,
  onChange,
  'aria-label': label,
  invalid,
}: TrackerCountInputProps) {
  const [text, setText] = useState(value === null ? '' : String(value));

  useEffect(() => {
    setText((current) => (parse(current) === value ? current : String(value ?? '')));
  }, [value]);

  return (
    <Stack align="center" gap="3" role="group" aria-label={label}>
      <IconButton
        icon={Minus}
        variant="outline"
        aria-label={`${label}, one less`}
        disabled={value === null || value <= 0}
        onClick={() => onChange(Math.max(0, (value ?? 0) - 1))}
      />
      <Input
        aria-label={`${label}, count`}
        inputMode="numeric"
        w="16"
        textAlign="center"
        value={text}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parse(event.target.value));
        }}
      />
      <IconButton
        icon={Plus}
        variant="outline"
        aria-label={`${label}, one more`}
        onClick={() => onChange((value ?? 0) + 1)}
      />
    </Stack>
  );
}
