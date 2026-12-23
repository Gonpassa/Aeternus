import { Home } from 'lucide-react';
import { GOAL_HOME_LIMIT } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useGoals, useSetGoalHome } from '../../api/goalHooks.ts';
import { homeGoalIds, homeIsFull, withHome, withoutHome } from '../../utils/homeOrder.ts';

// Puts one active goal on home or takes it off. A goal added goes last; up to three fit, so
// when home is full the button is off and says why rather than silently replacing one.
export function HomeControl({ goalId }: { goalId: number }) {
  const goals = useGoals();
  const setHome = useSetGoalHome();

  if (!goals.data) return null;
  const ids = homeGoalIds(goals.data);
  const onHome = ids.includes(goalId);
  const full = !onHome && homeIsFull(ids);

  return (
    <Stack direction="column" gap="1" align="flex-start">
      <Button
        variant="outline"
        aria-pressed={onHome}
        disabled={full}
        loading={setHome.isPending}
        onClick={() =>
          setHome.mutate({ goalIds: onHome ? withoutHome(ids, goalId) : withHome(ids, goalId) })
        }
      >
        <Home size={16} aria-hidden="true" /> {onHome ? 'On home' : 'Show on home'}
      </Button>
      {full && (
        <Text variant="muted">
          Home holds {GOAL_HOME_LIMIT} goals. Take one off home to make room.
        </Text>
      )}
    </Stack>
  );
}
