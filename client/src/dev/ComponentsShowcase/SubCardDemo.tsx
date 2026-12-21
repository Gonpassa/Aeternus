import { SubCard } from '../../atoms/SubCard/SubCard.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { Section } from './Section.tsx';

export function SubCardDemo() {
  return (
    <Section title="SubCard" description="a card inside a card, one level only">
      <SubCard>
        <Text textStyle="body">A sub-card holds what belongs to its parent.</Text>
      </SubCard>
    </Section>
  );
}
