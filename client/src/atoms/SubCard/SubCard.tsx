/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function SubCard` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef } from 'react';
import { Box, type BoxProps } from '@chakra-ui/react';

// A card inside a card: a tinted, rounded panel with no shadow, for what belongs to the card it
// sits in - a Link built from a note, the author's words. One level only; the shadow stays the
// parent's.
export const SubCard = forwardRef<HTMLDivElement, BoxProps>(function SubCard(props, ref) {
  return <Box ref={ref} bg="subtle" borderRadius="controls" px="3.5" py="3" {...props} />;
});
