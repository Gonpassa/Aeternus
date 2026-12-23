import type { GoalWithMilestones } from '@nee3/shared-types';
import { Heading } from '../../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { useCreateCheckIn } from '../../../api/goalHooks.ts';
import { headlineProgress, nextMilestone, progressName } from '../../../utils/goalProgress.ts';
import { goalTimeLabel } from '../../../utils/goalTime.ts';
import { CheckInForm } from '../../CheckInForm/CheckInForm.tsx';
import { GoalProgressBar } from '../../GoalProgressBar/GoalProgressBar.tsx';

// One goal of the Sunday check-in: what it is and where it stands, above the form that saves
// a check-in for it.
export function CheckInStep({
  goal,
  today,
  position,
  total,
  onSkip,
  onSaved,
}: {
  goal: GoalWithMilestones;
  today: string;
  position: number;
  total: number;
  onSkip: () => void;
  onSaved: () => void;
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
          <GoalProgressBar
            reading={progress}
            name={goal.progress ? progressName(goal.progress) : 'Milestones'}
          />
        )}
        {next && (
          <Text textStyle="label" color="muted">
            Next: {next.title}
          </Text>
        )}
      </Stack>
      <CheckInForm
        goal={goal}
        localDate={today}
        submitLabel="Save and next"
        cancelLabel="Skip this one"
        onCancel={onSkip}
        onSubmit={async (input) => {
          await checkIn.mutateAsync(input);
          onSaved();
        }}
      />
      <Text variant="muted">Skipping leaves this goal for another day. Nothing is lost.</Text>
    </Stack>
  );
}
