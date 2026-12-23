import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { SundayCheckIn } from '../../modules/goals/components/SundayCheckIn/SundayCheckIn.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';

function CheckInPage() {
  return (
    <PageContainer maxW="4xl" centered>
      <Heading as="h1" mb="4" variant="page">
        Sunday check-in
      </Heading>
      <SundayCheckIn />
    </PageContainer>
  );
}

export const Route = createFileRoute('/goals/check-in')({
  component: CheckInPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
