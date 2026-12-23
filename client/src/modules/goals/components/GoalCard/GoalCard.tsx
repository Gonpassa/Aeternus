import { Link } from '@tanstack/react-router';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { goalTimeLabel } from '../../utils/goalTime.ts';
import { headlineProgress, nextMilestone, progressName } from '../../utils/goalProgress.ts';
import { GoalProgressBar } from '../GoalProgressBar/GoalProgressBar.tsx';

// One goal as the Goals page lists it: the title, its year and countdown, why it matters, and
// the one progress reading. Nothing here is a status of the user's effort -
// an ended goal shows how it ended and the note it ended with, and an active one shows time
// only as a countdown (ADR 0019).
export function GoalCard({ goal, today }: { goal: GoalWithMilestones; today: string }) {
  const time = goalTimeLabel(goal, today);
  const progress = goal.status === 'active' ? headlineProgress(goal) : null;
  const next = goal.status === 'active' ? nextMilestone(goal.milestones) : undefined;

  return (
    <Stack as="li" listStyleType="none">
      {/* The whole card is the link, so a click anywhere on it opens the goal. */}
      <Card
        asChild
        display="block"
        w="100%"
        color="inherit"
        textDecoration="none"
        _hover={{ borderColor: 'inkBlue' }}
        _focusVisible={{ boxShadow: 'focusRing', outline: 'none' }}
      >
        <Link to="/goals/$goalId" params={{ goalId: String(goal.id) }}>
          <Stack direction="column" gap="2">
            <Stack align="center" gap="2" wrap="wrap">
              <Heading as="h3" variant="card">
                {goal.title}
              </Heading>
              <Chip tone="inkBlue">{goal.year ?? 'Someday'}</Chip>
              {goal.status === 'achieved' && <Chip tone="moss">Achieved</Chip>}
              {goal.status === 'let_go' && <Chip>Let go</Chip>}
            </Stack>
            {time && (
              <Text textStyle="label" color="inkBlue">
                {time}
              </Text>
            )}
            {goal.why && (
              <Text variant="muted" lineClamp="2">
                {goal.why}
              </Text>
            )}
            {goal.status !== 'active' && goal.statusNote && (
              <Text variant="muted" lineClamp="2">
                {goal.statusNote}
              </Text>
            )}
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
        </Link>
      </Card>
    </Stack>
  );
}
