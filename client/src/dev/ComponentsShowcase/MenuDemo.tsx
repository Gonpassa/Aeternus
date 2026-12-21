import { EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { IconButton } from '../../atoms/IconButton/IconButton.tsx';
import { Menu } from '../../atoms/Menu/Menu.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Section } from './Section.tsx';

export function MenuDemo() {
  return (
    <Section
      title="Menu" description="actions behind one control"
    >
      <Stack gap="4" align="flex-start" wrap="wrap">
        <Menu
          trigger={<IconButton icon={EllipsisIcon} aria-label="More actions" variant="ghost" />}
          items={[
            { value: 'edit', label: 'Edit', icon: PencilIcon, onSelect: () => undefined },
            {
              value: 'delete',
              label: 'Delete',
              icon: Trash2Icon,
              destructive: true,
              onSelect: () => undefined,
            },
          ]}
        />
      </Stack>
    </Section>
  );
}
