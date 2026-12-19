/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function FieldLabel` names the
   ref-forwarding component for DevTools, and remaining props are forwarded via
   `{...props}` to the underlying Chakra primitive. */
import { forwardRef } from 'react';
import { chakra, type HTMLChakraProps } from '@chakra-ui/react';

export interface FieldLabelProps extends HTMLChakraProps<'label'> {
  eyebrow?: boolean;
}

// Every field label is the label rung; an eyebrow label sits quieter, in the muted ink.
const eyebrowStyle = {
  color: 'muted',
} as const;

export const FieldLabel = forwardRef<HTMLLabelElement, FieldLabelProps>(function FieldLabel(
  { eyebrow = false, ...props },
  ref,
) {
  return (
    <chakra.label
      ref={ref}
      display="flex"
      flexDirection="column"
      gap="1.5"
      textStyle="label"
      color="ink"
      {...(eyebrow ? eyebrowStyle : undefined)}
      {...props}
    />
  );
});
