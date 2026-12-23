import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { toIsoDate } from '../../../../utils/dateUtils.ts';
import { useCreateCheckIn, useGoals, useGoalSummary } from '../../api/goalHooks.ts';
import { headlineProgress, nextMilestone } from '../../utils/goalProgress.ts';
import { goalTimeLabel } from '../../utils/goalTime.ts';
import { CheckInForm } from '../CheckInForm/CheckInForm.tsx';
import { GoalProgressBar } from '../GoalProgressBar/GoalProgressBar.tsx';

function CheckInStep({
  goal,
  today,
  position,
  total,
  onSkip,
}: {
  goal: GoalWithMilestones;
  today: string;
  position: number;
  total: number;
  onSkip: () => void;
}) {
  const checkIn = useCreateCheckIn(goal.id);
  const time = goalTimeLabel(goal, today);
  const progress = headlineProgress(goal);
  const next = nextMilestone(goal.milestones);

  return (
    <Stack direction="column" gap="4">
      <Stack direction="column" gap="2">
        <Text textStyle="label" color="muted">
          {position} of {total}
        </Text>
        <Heading as="h2" variant="page">
          {goal.title}
        </Heading>
        {time && (
          <Text textStyle="label" color="inkBlue">
            {time}
          </Text>
        )}
        {goal.why && <Text whiteSpace="pre-wrap">{goal.why}</Text>}
        {progress && (
          <GoalProgressBar reading={progress} name={goal.measure?.name ?? 'Milestones'} />
        )}
        {next && (
          <Text textStyle="label" color="muted">
            Next: {next.title}
          </Text>
        )}
      </Stack>
      {/* A saved check-in drops this goal from the open list, which moves to the next one. */}
      <CheckInForm
        goal={goal}
        localDate={today}
        onCancel={onSkip}
        onSubmit={async (input) => {
          await checkIn.mutateAsync(input);
        }}
      />
      <Text variant="muted">Cancel leaves this goal for another day. Nothing is lost.</Text>
    </Stack>
  );
}

// The Sunday check-in: the goals not yet checked in on this week, one at a time, each with
// the same form as a goal's own page. Skipping a goal only moves on; the goal stays open until
// the week ends and nothing carries over (ADR 0019).
export function SundayCheckIn() {
  const today = toIsoDate(new Date());
  const summary = useGoalSummary(today);
  const goals = useGoals();
  const [skipped, setSkipped] = useState<number[]>([]);

  if (summary.isPending || goals.isPending) return <LoadingGate minH="30vh" />;
  if (summary.isError || goals.isError || !summary.data || !goals.data) {
    return <Text variant="muted">Your check-in could not be loaded.</Text>;
  }

  const byId = new Map(goals.data.map((goal) => [goal.id, goal]));
  const open = summary.data.openCheckInGoalIds
    .map((id) => byId.get(id))
    .filter((goal): goal is GoalWithMilestones => goal !== undefined);
  const remaining = open.filter((goal) => !skipped.includes(goal.id));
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
      position={skipped.length + 1}
      total={skipped.length + remaining.length}
      onSkip={() => setSkipped((ids) => [...ids, current.id])}
    />
  );
}
