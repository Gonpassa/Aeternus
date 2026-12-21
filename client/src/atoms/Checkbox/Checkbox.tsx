import type { ReactNode } from 'react';
import { Checkbox as ChakraCheckbox } from '@chakra-ui/react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}

// A tick box with its label, for a fact the user marks true the moment it is (a milestone
// reached). The label is the accessible name, so there is no separate aria-label to forget.
export function Checkbox({ checked, onChange, disabled, children }: CheckboxProps) {
  return (
    <ChakraCheckbox.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={(details) => onChange(details.checked === true)}
      alignItems="center"
      gap="3"
    >
      <ChakraCheckbox.HiddenInput />
      <ChakraCheckbox.Control
        borderWidth="1px"
        borderColor="line"
        borderRadius="controls"
        bg="surface"
        _checked={{ bg: 'inkBlue', borderColor: 'inkBlue', color: 'surface' }}
        _focusVisible={{ boxShadow: 'focusRing', outline: 'none' }}
      >
        <ChakraCheckbox.Indicator />
      </ChakraCheckbox.Control>
      <ChakraCheckbox.Label textStyle="body" color="ink">
        {children}
      </ChakraCheckbox.Label>
    </ChakraCheckbox.Root>
  );
}
