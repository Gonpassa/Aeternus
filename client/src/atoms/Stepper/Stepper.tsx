import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Input } from '../Input/Input.tsx';
import { IconButton } from '../IconButton/IconButton.tsx';
import { Stack } from '../Stack/Stack.tsx';
import { Text } from '../Text/Text.tsx';
import { commitText, stepValue } from './Stepper.utils.ts';

export interface StepperProps {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Names the field; the buttons read "Fewer <label>" and "More <label>". */
  'aria-label': string;
  min?: number;
  max?: number;
  step?: number;
  /** An empty field is a value (null), such as a weight asked the first time. */
  allowEmpty?: boolean;
  /** Takes fractions such as 47.5; otherwise typed values round to whole numbers. */
  decimal?: boolean;
  placeholder?: string;
  unit?: string;
}

// A minus button, a typed value and a plus button, each 40 px tall for a thumb. The buttons
// step; the field takes any number the user types and commits it when it loses focus or on
// Enter, so a half-typed "1" never reorders anything a caller derives from the value.
export function Stepper({
  value,
  onChange,
  'aria-label': label,
  min = 1,
  max = 999,
  step = 1,
  allowEmpty = false,
  decimal = false,
  placeholder,
  unit,
}: StepperProps) {
  const [text, setText] = useState(value === null ? '' : String(value));

  useEffect(() => {
    setText(value === null ? '' : String(value));
  }, [value]);

  const commit = () => {
    const next = commitText(text, { min, max, allowEmpty, decimal });
    if (next === undefined) setText(value === null ? '' : String(value));
    else {
      setText(next === null ? '' : String(next));
      if (next !== value) onChange(next);
    }
  };
  const press = (direction: -1 | 1) => {
    const next = stepValue(value, direction, { min, max, step, allowEmpty });
    if (next !== value) onChange(next);
  };

  return (
    <Stack align="center" gap="2">
      <IconButton
        icon={Minus}
        variant="outline"
        aria-label={`Fewer ${label}`}
        onClick={() => press(-1)}
      />
      <Input
        aria-label={label}
        inputMode={decimal ? 'decimal' : 'numeric'}
        textAlign="center"
        w="20"
        h="10"
        value={text}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
        }}
      />
      <IconButton
        icon={Plus}
        variant="outline"
        aria-label={`More ${label}`}
        onClick={() => press(1)}
      />
      {unit && <Text variant="muted">{unit}</Text>}
    </Stack>
  );
}
