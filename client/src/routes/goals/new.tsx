import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { useCreateGoal } from '../../modules/goals/api/goalHooks.ts';
import { GoalForm } from '../../modules/goals/components/GoalForm/GoalForm.tsx';
import { yearStartYear } from '../../modules/goals/utils/goalYearStart.ts';
import { toIsoDate } from '../../utils/dateUtils.ts';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';

function NewGoalPage() {
  const navigate = useNavigate();
  const createGoal = useCreateGoal();

  return (
    <PageContainer maxW="4xl" centered>
      <Heading as="h1" mb="4" variant="page">
        New goal
      </Heading>
      <GoalForm
        thisYear={new Date().getFullYear()}
        // Inside the year-start window the form starts on the year being started.
        defaultYear={yearStartYear(toIsoDate(new Date())) ?? undefined}
        onSubmit={async (input) => {
          const goal = await createGoal.mutateAsync(input);
          navigate({ to: '/goals/$goalId', params: { goalId: String(goal.id) } });
        }}
        onDiscard={() => navigate({ to: '/goals' })}
      />
    </PageContainer>
  );
}

export const Route = createFileRoute('/goals/new')({
  component: NewGoalPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
