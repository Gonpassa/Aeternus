import { createFileRoute, getRouteApi } from '@tanstack/react-router';
import { requireAuth } from '../../../auth/requireAuth.ts';
import { RoutineGraphsPage } from '../../../modules/workouts/components/RoutineGraphsPage/RoutineGraphsPage.tsx';

const routeApi = getRouteApi('/workouts/routines/$routineId');

function RoutinePage() {
  const { routineId } = routeApi.useParams();
  return <RoutineGraphsPage routineId={Number(routineId)} />;
}

export const Route = createFileRoute('/workouts/routines/$routineId')({
  component: RoutinePage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
