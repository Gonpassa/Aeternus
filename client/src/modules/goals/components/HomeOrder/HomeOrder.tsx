import { ArrowDown, ArrowUp } from 'lucide-react';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useSetGoalHome } from '../../api/goalHooks.ts';
import { homeGoalIds, moveHome } from '../../utils/homeOrder.ts';

// The order the goals on home appear in. Only worth showing with two or more.
export function HomeOrder({ goals }: { goals: GoalWithMilestones[] }) {
  const setHome = useSetGoalHome();
  const ids = homeGoalIds(goals);
  if (ids.length < 2) return null;
  const titles = new Map(goals.map((goal) => [goal.id, goal.title]));

  return (
    <Stack as="section" direction="column" gap="2" mb="8" aria-label="Order on home">
      <Heading as="h2" variant="section">
        On home
      </Heading>
      <Stack as="ol" direction="column" gap="2" m="0" p="0">
        {ids.map((id, index) => (
          <Stack as="li" key={id} listStyleType="none" align="center" gap="2">
            <Text flex="1">{titles.get(id)}</Text>
            <IconButton
              aria-label={`Move ${titles.get(id)} up`}
              disabled={index === 0 || setHome.isPending}
              icon={ArrowUp}
              size="sm"
              variant="ghost"
              onClick={() => setHome.mutate({ goalIds: moveHome(ids, id, -1) })}
            />
            <IconButton
              aria-label={`Move ${titles.get(id)} down`}
              disabled={index === ids.length - 1 || setHome.isPending}
              icon={ArrowDown}
              size="sm"
              variant="ghost"
              onClick={() => setHome.mutate({ goalIds: moveHome(ids, id, 1) })}
            />
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
