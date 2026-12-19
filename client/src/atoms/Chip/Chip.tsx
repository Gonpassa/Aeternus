/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function Chip` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef } from 'react';
import { Box, type BoxProps } from '@chakra-ui/react';

export type ChipTone = 'neutral' | 'rust' | 'moss' | 'inkBlue';

export interface ChipProps extends Omit<BoxProps, 'color'> {
  tone?: ChipTone;
}

// A tinted pill carrying a short locator: the section a note is filed under, a topic. Tone
// picks the accent; neutral is the quiet default for a topic that is not a category.
export const Chip = forwardRef<HTMLSpanElement, ChipProps>(function Chip(
  { tone = 'neutral', ...props },
  ref,
) {
  const toned =
    tone === 'neutral' ? { bg: 'subtle', color: 'muted' } : { bg: `${tone}/10`, color: tone };

  return (
    <Box
      ref={ref}
      as="span"
      display="inline-flex"
      alignItems="center"
      gap="1.5"
      maxW="100%"
      px="2.5"
      py="1"
      borderRadius="pills"
      textStyle="label"
      {...toned}
      {...props}
    />
  );
});
