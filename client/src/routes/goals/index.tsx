import { createFileRoute, Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { requireAuth } from '../../auth/requireAuth.ts';
import { useGoals } from '../../modules/goals/api/goalHooks.ts';
import { HomeOrder } from '../../modules/goals/components/HomeControl/HomeOrder.tsx';
import { GoalList } from '../../modules/goals/components/GoalList/GoalList.tsx';
import { toIsoDate } from '../../utils/dateUtils.ts';

import { Button } from '../../atoms/Button/Button.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';

function GoalsIndexPage() {
  const goals = useGoals();

  return (
    <PageContainer maxW="4xl" centered>
      <Stack mb="6" align="center" justify="space-between">
        <Heading as="h1" variant="page">
          Goals
        </Heading>
        <Button asChild>
          <Link to="/goals/new">
            <Plus size={16} aria-hidden="true" /> New goal
          </Link>
        </Button>
      </Stack>

      {goals.data && <HomeOrder goals={goals.data} />}
      {goals.isPending && <LoadingGate minH="30vh" />}
      {goals.isError && <Text variant="muted">Your goals could not be loaded.</Text>}
      {!goals.isPending && !goals.isError && (goals.data?.length ?? 0) === 0 && (
        <Text variant="muted">
          No goals yet. Set one to keep the direction you are heading in in front of you.
        </Text>
      )}
      {!goals.isPending && !goals.isError && (goals.data?.length ?? 0) > 0 && (
        <GoalList goals={goals.data ?? []} today={toIsoDate(new Date())} />
      )}
    </PageContainer>
  );
}

export const Route = createFileRoute('/goals/')({
  component: GoalsIndexPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
