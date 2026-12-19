import { Chip } from '../../atoms/Chip/Chip.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Section } from './Section.tsx';

export function ChipDemo() {
  return (
    <Section title="Chip" description="topic and locator pills, from atoms/Chip">
      <Stack gap="2" wrap="wrap" align="center">
        <Chip>Neutral topic</Chip>
        <Chip tone="rust">Rust</Chip>
        <Chip tone="moss">Moss</Chip>
        <Chip tone="inkBlue">Ink blue</Chip>
      </Stack>
    </Section>
  );
}
