import type { GoalWithMilestones } from '@nee3/shared-types';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { groupGoals } from '../../utils/groupGoals.ts';
import { GoalCard } from '../GoalCard/GoalCard.tsx';

export function GoalList({ goals, today }: { goals: GoalWithMilestones[]; today: string }) {
  return (
    <Stack direction="column" gap="8">
      {groupGoals(goals).map((group) => (
        <Stack as="section" key={group.key} direction="column" gap="3" aria-label={group.title}>
          <Heading as="h2" variant="section">
            {group.title}
          </Heading>
          <Stack as="ul" direction="column" gap="3" m="0" p="0">
            {group.goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} today={today} />
            ))}
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}
