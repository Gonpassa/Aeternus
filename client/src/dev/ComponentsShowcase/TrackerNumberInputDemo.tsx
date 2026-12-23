import { useState } from 'react';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { TrackerNumberInput } from '../../atoms/TrackerNumberInput/TrackerNumberInput.tsx';
import { TrackerValue } from '../../atoms/TrackerValue/TrackerValue.tsx';
import { Section } from './Section.tsx';

export function TrackerNumberInputDemo() {
  const [value, setValue] = useState<number | null>(72.5);
  return (
    <Section
      title="TrackerNumberInput"
      description="a number field with its unit, from atoms/TrackerNumberInput - type 12. or a minus sign and the text stays as typed"
    >
      <Stack align="center" gap="4" wrap="wrap">
        <TrackerNumberInput aria-label="Body weight" unit="kg" value={value} onChange={setValue} />
        <Text variant="muted">Reads as</Text>
        <TrackerValue kind="number" unit="kg" value={value} />
      </Stack>
    </Section>
  );
}
