import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { WorkoutsHome } from '../../modules/workouts/components/WorkoutsHome/WorkoutsHome.tsx';

export const Route = createFileRoute('/workouts/')({
  component: WorkoutsHome,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
