import { useEffect, useState } from 'react';
import { Input } from '../Input/Input.tsx';
import { Stack } from '../Stack/Stack.tsx';
import { Text } from '../Text/Text.tsx';

export interface TrackerNumberInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  'aria-label': string;
  unit?: string | null;
  id?: string;
  placeholder?: string;
  invalid?: boolean;
}

const parse = (text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

// A number field with its unit beside it. The text being typed is kept apart from the value,
// so "12." and "-" survive between keystrokes; text that is not a number reads as no value.
export function TrackerNumberInput({
  value,
  onChange,
  unit = null,
  invalid,
  ...inputProps
}: TrackerNumberInputProps) {
  const [text, setText] = useState(value === null ? '' : String(value));

  useEffect(() => {
    setText((current) => (parse(current) === value ? current : String(value ?? '')));
  }, [value]);

  return (
    <Stack align="center" gap="2">
      <Input
        // eslint-disable-next-line react/jsx-props-no-spreading -- id, label and placeholder
        {...inputProps}
        inputMode="decimal"
        value={text}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parse(event.target.value));
        }}
      />
      {unit && <Text variant="muted">{unit}</Text>}
    </Stack>
  );
}
