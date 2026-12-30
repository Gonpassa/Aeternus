/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   Mirrors the Button.tsx wrapper pattern: `function NoteCard` names the ref-forwarding
   component for DevTools, and remaining props are forwarded via `{...props}` to the
   underlying Chakra primitive. */
import { forwardRef, type ReactNode } from 'react';
import { Box, type BoxProps } from '@chakra-ui/react';
import { Chip, type ChipTone } from '../Chip/Chip.tsx';
import { Text } from '../Text/Text.tsx';

export type NoteCardAccent = Exclude<ChipTone, 'neutral'>;

export interface NoteCardProps extends BoxProps {
  label: ReactNode;
  catalogNumber: ReactNode;
  accent?: NoteCardAccent;
}

// A note as a soft white card. Where it is filed is a locator chip in the header, with the
// position quietly at the far end, instead of a tab cut into the card's edge.
export const NoteCard = forwardRef<HTMLDivElement, NoteCardProps>(function NoteCard(
  { label, catalogNumber, accent = 'rust', children, ...props },
  ref,
) {
  return (
    <Box
      ref={ref}
      bg="surface"
      borderWidth="1px"
      borderColor="line"
      borderRadius="cards"
      boxShadow="card"
      p="5"
      {...props}
    >
      <Box
        display="flex"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap="2"
        mb="3"
      >
        <Chip tone={accent}>{label}</Chip>
        <Text
          // A rendered catalog number is decoration - it repeats what the card already says in
          // readable form. A node the caller passes is the caller's own business, and hiding it
          // would put a focusable input behind aria-hidden.
          aria-hidden={typeof catalogNumber === 'string' ? 'true' : undefined}
          textStyle="label"
          // A long Locator wraps inside the card, right-aligned, rather than running past it.
          minW="0"
          textAlign="right"
          overflowWrap="anywhere"
          fontWeight="400"
          color="muted"
        >
          {catalogNumber}
        </Text>
      </Box>

      {children && (
        <Text as="div" textStyle="body" fontFamily="ui" color="ink">
          {children}
        </Text>
      )}
    </Box>
  );
});
