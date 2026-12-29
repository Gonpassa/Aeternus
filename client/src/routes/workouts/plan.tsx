import { createFileRoute, getRouteApi } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';
import { PlanPage, type PlanTab } from '../../modules/workouts/components/PlanPage/PlanPage.tsx';

const routeApi = getRouteApi('/workouts/plan');

function WorkoutPlanPage() {
  const { tab = 'routines' } = routeApi.useSearch();
  const navigate = routeApi.useNavigate();

  return (
    <PageContainer maxW="wide" centered>
      <PlanPage tab={tab} onTabChange={(next: PlanTab) => navigate({ search: { tab: next } })} />
    </PageContainer>
  );
}

export const Route = createFileRoute('/workouts/plan')({
  component: WorkoutPlanPage,
  validateSearch: (search: Record<string, unknown>): { tab?: PlanTab } =>
    search.tab === 'exercises' ? { tab: 'exercises' } : {},
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
