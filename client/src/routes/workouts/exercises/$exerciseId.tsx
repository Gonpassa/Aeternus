import { createFileRoute, getRouteApi } from '@tanstack/react-router';
import { requireAuth } from '../../../auth/requireAuth.ts';
import { PageContainer } from '../../../atoms/PageContainer/PageContainer.tsx';
import { ExerciseDetail } from '../../../modules/workouts/components/ExerciseDetail/ExerciseDetail.tsx';

const routeApi = getRouteApi('/workouts/exercises/$exerciseId');

function ExercisePage() {
  const { exerciseId } = routeApi.useParams();
  const { routine } = routeApi.useSearch();

  return (
    <PageContainer maxW="wide" centered>
      <ExerciseDetail exerciseId={Number(exerciseId)} routineId={routine} />
    </PageContainer>
  );
}

export const Route = createFileRoute('/workouts/exercises/$exerciseId')({
  component: ExercisePage,
  // The routine the row was opened from, which is what Replace changes.
  validateSearch: (search: Record<string, unknown>): { routine?: number } => {
    const routine = Number(search.routine);
    return Number.isInteger(routine) && routine > 0 ? { routine } : {};
  },
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
