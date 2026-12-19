import { NoteCard } from '../../atoms/NoteCard/NoteCard.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Section } from './Section.tsx';

export function NoteCardDemo() {
  return (
    <Section title="NoteCard" description="locator chip and position, from atoms/NoteCard">
      <Stack gap="4" wrap="wrap" align="flex-start">
        <Stack w="18rem" direction="column">
          <NoteCard label="Journal" catalogNumber="No. 014">
            Started the morning with coffee on the porch and a page of longhand notes before
            anything else.
          </NoteCard>
        </Stack>
        <Stack w="18rem" direction="column">
          <NoteCard label="Catalog" catalogNumber="No. 032" accent="moss">
            A second category, using the moss chip instead of rust.
          </NoteCard>
        </Stack>
        <Stack w="18rem" direction="column">
          <NoteCard label="Journal" catalogNumber="No. 041" />
        </Stack>
      </Stack>
    </Section>
  );
}
