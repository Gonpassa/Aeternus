/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function Card` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef } from 'react';
import { Box, type BoxProps } from '@chakra-ui/react';

export type CardPadding = 'none' | 'sm' | 'md';

export interface CardProps extends Omit<BoxProps, 'padding'> {
  padding?: CardPadding;
}

const paddingValue: Record<CardPadding, string> = {
  none: '0',
  sm: '3',
  md: '4',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { padding = 'md', ...props },
  ref,
) {
  return (
    <Box
      ref={ref}
      borderWidth="1px"
      borderColor="line"
      borderRadius="cards"
      boxShadow="card"
      bg="surface"
      p={paddingValue[padding]}
      {...props}
    />
  );
});
