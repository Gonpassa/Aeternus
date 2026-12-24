import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { WorkoutScreen } from '../../modules/workouts/components/WorkoutScreen/WorkoutScreen.tsx';

export const Route = createFileRoute('/workouts/workout')({
  component: WorkoutScreen,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
