import { createFileRoute, Link } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { Button } from '../../atoms/Button/Button.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';
import { Text } from '../../atoms/Text/Text.tsx';

// The workout screen and the home card arrive with the logging pass; until then Workouts is
// the plan.
function WorkoutsIndexPage() {
  return (
    <PageContainer maxW="4xl" centered>
      <Heading as="h1" variant="page" mb="4">
        Workouts
      </Heading>
      <Text variant="muted" mb="4">
        Your routines and exercises live on the plan page.
      </Text>
      <Button asChild>
        <Link to="/workouts/plan">Your plan</Link>
      </Button>
    </PageContainer>
  );
}

export const Route = createFileRoute('/workouts/')({
  component: WorkoutsIndexPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
