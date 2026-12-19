/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   `forwardRef` is named `function PopoverContent` for React DevTools/component
   stack display, which arrow functions can't provide and which necessarily
   shadows the outer `PopoverContent` binding; remaining props are forwarded via
   `{...props}` to the underlying Chakra primitives, which is the point of a
   thin wrapper like this one. */
import { forwardRef } from 'react';
import { Popover as ChakraPopover, Portal } from '@chakra-ui/react';

function Popover(props: ChakraPopover.RootProps) {
  return <ChakraPopover.Root {...props} />;
}

function PopoverTrigger(props: ChakraPopover.TriggerProps) {
  return <ChakraPopover.Trigger {...props} />;
}

function PopoverAnchor(props: ChakraPopover.AnchorProps) {
  return <ChakraPopover.Anchor {...props} />;
}

const PopoverContent = forwardRef<HTMLDivElement, ChakraPopover.ContentProps>(
  function PopoverContent(props, ref) {
    return (
      <Portal>
        <ChakraPopover.Positioner>
          <ChakraPopover.Content
            ref={ref}
            bg="surface"
            borderWidth="1px"
            borderColor="line"
            borderRadius="cards"
            p="4"
            boxShadow="floating"
            {...props}
          />
        </ChakraPopover.Positioner>
      </Portal>
    );
  },
);

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
