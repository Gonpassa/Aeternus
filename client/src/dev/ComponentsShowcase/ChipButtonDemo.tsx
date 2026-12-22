import { ChipButton } from '../../atoms/ChipButton/ChipButton.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Section } from './Section.tsx';

export function ChipButtonDemo() {
  return (
    <Section title="ChipButton" description="a pressable chip, for a suggestion taken in one tap">
      <Stack gap="2" wrap="wrap" align="center">
        <ChipButton>Chapter 1</ChipButton>
        <ChipButton>Introduction</ChipButton>
      </Stack>
    </Section>
  );
}
