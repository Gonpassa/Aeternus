import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { HistoryPage } from '../../modules/workouts/components/HistoryPage/HistoryPage.tsx';

export const Route = createFileRoute('/workouts/history')({
  component: HistoryPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
