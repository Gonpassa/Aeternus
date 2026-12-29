import { Card } from '../../atoms/Card/Card.tsx';
import { SideColumnLayout } from '../../atoms/SideColumnLayout/SideColumnLayout.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { Section } from './Section.tsx';

export function SideColumnLayoutDemo() {
  return (
    <Section
      title="SideColumnLayout"
      description="main column up to 640px and a right column of 300px (340px from 1280px) from 1024px; under it the aside sits below. Widen the window to see it."
    >
      <SideColumnLayout
        aside={
          <Card>
            <Text>The right column.</Text>
          </Card>
        }
      >
        <Card h="12rem">
          <Text>The main column.</Text>
        </Card>
      </SideColumnLayout>
    </Section>
  );
}
