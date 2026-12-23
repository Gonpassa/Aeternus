import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { toIsoDate } from '../../../../utils/dateUtils.ts';
import { useGoals, useGoalSummary } from '../../api/goalHooks.ts';
import { CheckInStep } from './CheckInStep/CheckInStep.tsx';

// The Sunday check-in: the goals not yet checked in on this week, one at a time, each with
// the same form as a goal's own page. Skipping a goal only moves on; the goal stays open until
// the week ends and nothing carries over (ADR 0019).
export function SundayCheckIn() {
  const today = toIsoDate(new Date());
  const summary = useGoalSummary(today);
  const goals = useGoals();
  // Goals already walked past, saved or skipped. A saved goal leaves the open list on the
  // next read, so it is remembered here to keep the position and the total steady.
  const [walked, setWalked] = useState<number[]>([]);

  if (summary.isPending || goals.isPending) return <LoadingGate minH="30vh" />;
  if (summary.isError || goals.isError || !summary.data || !goals.data) {
    return <Text variant="muted">Your check-in could not be loaded.</Text>;
  }

  const byId = new Map(goals.data.map((goal) => [goal.id, goal]));
  const open = summary.data.openCheckInGoalIds
    .map((id) => byId.get(id))
    .filter((goal): goal is GoalWithMilestones => goal !== undefined);
  const remaining = open.filter((goal) => !walked.includes(goal.id));
  const current = remaining[0];

  if (!current) {
    return (
      <Stack direction="column" gap="3" align="flex-start">
        <Text>
          {open.length === 0
            ? 'No goal is waiting for a check-in this week.'
            : 'That is the check-in for now. The rest wait until you open it again.'}
        </Text>
        <Button asChild variant="outline">
          <Link to="/">Back to home</Link>
        </Button>
      </Stack>
    );
  }

  return (
    <CheckInStep
      key={current.id}
      goal={current}
      today={today}
      position={walked.length + 1}
      total={walked.length + remaining.length}
      onSkip={() => setWalked((ids) => [...ids, current.id])}
      onSaved={() => setWalked((ids) => [...ids, current.id])}
    />
  );
}
