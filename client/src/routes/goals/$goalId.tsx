import { createFileRoute, getRouteApi } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { GoalView } from '../../modules/goals/components/GoalView/GoalView.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';

const routeApi = getRouteApi('/goals/$goalId');

function GoalPage() {
  const { goalId } = routeApi.useParams();

  return (
    <PageContainer maxW="4xl" centered>
      <GoalView goalId={Number(goalId)} />
    </PageContainer>
  );
}

export const Route = createFileRoute('/goals/$goalId')({
  component: GoalPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
