/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function ChipButton` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef } from 'react';
import { chakra, type HTMLChakraProps } from '@chakra-ui/react';

// A chip that can be pressed: a suggestion the reader takes up in one tap, such as a section
// they have already used. Quiet at rest, and it fills on hover so it reads as a control.
export const ChipButton = forwardRef<HTMLButtonElement, HTMLChakraProps<'button'>>(
  function ChipButton(props, ref) {
    return (
      <chakra.button
        ref={ref}
        type="button"
        display="inline-flex"
        alignItems="center"
        maxW="100%"
        px="2.5"
        py="1"
        borderRadius="pills"
        textStyle="label"
        bg="subtle"
        color="muted"
        cursor="pointer"
        _hover={{ bg: 'line', color: 'ink' }}
        {...props}
      />
    );
  },
);
