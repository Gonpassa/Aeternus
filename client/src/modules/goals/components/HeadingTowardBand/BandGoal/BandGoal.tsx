import { Link } from '@tanstack/react-router';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { Card } from '../../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../../atoms/Chip/Chip.tsx';
import { Heading } from '../../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { headlineProgress, nextMilestone, progressName } from '../../../utils/goalProgress.ts';
import { goalTimeLabel } from '../../../utils/goalTime.ts';
import { GoalProgressBar } from '../../GoalProgressBar/GoalProgressBar.tsx';

// One home goal in the band, the whole card a link to the goal.
export function BandGoal({ goal, today }: { goal: GoalWithMilestones; today: string }) {
  const time = goalTimeLabel(goal, today);
  const progress = headlineProgress(goal);
  const next = nextMilestone(goal.milestones);

  return (
    <Stack as="li" listStyleType="none" flex="1" minW="56">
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
              <Chip tone="inkBlue">{goal.year ?? 'Someday'}</Chip>
              {time && (
                <Text textStyle="label" color="inkBlue">
                  {time}
                </Text>
              )}
            </Stack>
            <Heading as="h3" variant="card">
              {goal.title}
            </Heading>
            {goal.why && (
              <Text variant="muted" lineClamp="2">
                {goal.why}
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
