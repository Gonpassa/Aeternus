import { useState } from 'react';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Stepper } from '../../atoms/Stepper/Stepper.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { Section } from './Section.tsx';

export function StepperDemo() {
  const [sets, setSets] = useState<number | null>(5);
  const [weight, setWeight] = useState<number | null>(200);
  return (
    <Section
      title="Stepper"
      description="minus, a typed value and plus, from atoms/Stepper - the weight steps 5 lb but takes any typed value, and empty is a value"
    >
      <Stack direction="column" gap="3" align="start">
        <Stack align="center" gap="3" wrap="wrap">
          <Text>Sets</Text>
          <Stepper aria-label="Sets" value={sets} min={1} max={10} onChange={setSets} />
        </Stack>
        <Stack align="center" gap="3" wrap="wrap">
          <Text>Weight</Text>
          <Stepper
            aria-label="Weight"
            value={weight}
            min={0}
            step={5}
            allowEmpty
            decimal
            placeholder="ask"
            unit="lb"
            onChange={setWeight}
          />
        </Stack>
      </Stack>
    </Section>
  );
}
