import { useRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Menu as ChakraMenu, Portal } from '@chakra-ui/react';

export interface MenuItem {
  value: string;
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  onSelect: () => void;
}

export interface MenuProps {
  // The element that opens the menu, usually an IconButton; it is cloned onto the menu's own
  // trigger, so it keeps its accessible name.
  trigger: ReactNode;
  items: readonly MenuItem[];
}

// A short list of actions behind one control: what a card offers rarely enough that a row of
// them would be noise. A destructive item reads in rust, since colour is only half the signal
// and its label already says what it does.
export function Menu({ trigger, items }: MenuProps) {
  // The chosen action runs once the menu has closed: the menu hands focus back to its trigger as
  // it closes, which would pull it out of a dialog the action had already opened.
  const chosen = useRef<(() => void) | null>(null);

  return (
    <ChakraMenu.Root
      positioning={{ placement: 'bottom-end' }}
      onExitComplete={() => {
        const action = chosen.current;
        chosen.current = null;
        action?.();
      }}
    >
      <ChakraMenu.Trigger asChild>{trigger}</ChakraMenu.Trigger>
      <Portal>
        <ChakraMenu.Positioner>
          <ChakraMenu.Content
            bg="surface"
            borderWidth="1px"
            borderColor="line"
            borderRadius="cards"
            boxShadow="floating"
            p="1.5"
            minW="11rem"
          >
            {items.map(({ value, label, icon: Icon, destructive = false, onSelect }) => (
              <ChakraMenu.Item
                key={value}
                value={value}
                onSelect={() => {
                  chosen.current = onSelect;
                }}
                display="flex"
                alignItems="center"
                gap="2.5"
                px="3"
                py="2"
                borderRadius="controls"
                textStyle="button"
                color={destructive ? 'rust' : 'ink'}
                cursor="pointer"
                _highlighted={{ bg: 'subtle' }}
              >
                {Icon && <Icon size={16} aria-hidden="true" />}
                {label}
              </ChakraMenu.Item>
            ))}
          </ChakraMenu.Content>
        </ChakraMenu.Positioner>
      </Portal>
    </ChakraMenu.Root>
  );
}
