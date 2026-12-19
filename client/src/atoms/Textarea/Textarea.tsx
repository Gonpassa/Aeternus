/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function Textarea` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef } from 'react';
import {
  Textarea as ChakraTextarea,
  type TextareaProps as ChakraTextareaProps,
} from '@chakra-ui/react';

export type TextareaProps = ChakraTextareaProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(props, ref) {
    return (
      <ChakraTextarea
        ref={ref}
        bg="surface"
        borderWidth="1px"
        borderColor="line"
        borderRadius="controls"
        textStyle="body"
        fontFamily="ui"
        color="ink"
        _placeholder={{ color: 'muted' }}
        _focusVisible={{ borderColor: 'inkBlue', boxShadow: 'focusRing', outline: 'none' }}
        {...props}
      />
    );
  },
);
