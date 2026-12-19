import { Card } from '../../atoms/Card/Card.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { Section } from './Section.tsx';

export function CardDemo() {
  return (
    <Section
      title="Card"
      description="white surface, card radius and one soft shadow, from atoms/Card"
    >
      <Stack gap="4" wrap="wrap" align="flex-start">
        <Card w="18rem">
          <Heading as="h3" variant="card" mb="1">
            A card title
          </Heading>
          <Text>Body copy reads in Newsreader on a white surface.</Text>
        </Card>
        <Card w="18rem" padding="sm">
          <Text variant="muted">A small-padding card.</Text>
        </Card>
      </Stack>
    </Section>
  );
}
