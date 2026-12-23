import { Link } from '@tanstack/react-router';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { toIsoDate } from '../../../../utils/dateUtils.ts';
import { useGoalSummary } from '../../api/goalHooks.ts';
import { yearStartYear } from '../../utils/goalYearStart.ts';
import { BandGoal } from './BandGoal/BandGoal.tsx';

// The "Heading toward" band at the top of home: the goals the user put on home, in their order,
// each with its year, countdown, why, progress and next milestone, so the direction is in front
// of them on every visit. Quiet states say what to do next and never what has been missed
// (ADR 0019): no goals yet, no goals on home, the year-start window, and the Sunday check-in.
export function HeadingTowardBand() {
  const today = toIsoDate(new Date());
  const summary = useGoalSummary(today);
  const startYear = yearStartYear(today);

  // Nothing until the summary is read, rather than a prompt that flickers away.
  if (!summary.data) return null;
  const { homeGoals, openCheckInCount, hasAnyGoals } = summary.data;

  return (
    <Stack as="section" direction="column" gap="3" mb="8" aria-label="Heading toward">
      <Stack align="baseline" justify="space-between" gap="3" wrap="wrap">
        <Heading as="h2" variant="section">
          Heading toward
        </Heading>
        <Stack gap="4" wrap="wrap">
          {openCheckInCount > 0 && (
            <Link to="/goals/check-in">
              <Text textStyle="button" color="inkBlue">
                Sunday check-in
              </Text>
            </Link>
          )}
          {hasAnyGoals && (
            <Link to="/goals">
              <Text textStyle="button" color="inkBlue">
                All goals
              </Text>
            </Link>
          )}
        </Stack>
      </Stack>

      {startYear !== null && (
        <Card>
          <Stack direction="column" gap="2" align="flex-start">
            <Heading as="h3" variant="card">
              A new year starts: set your goals for {startYear}
            </Heading>
            <Text variant="muted">
              A new year is a good moment to choose the direction you are heading in.
            </Text>
            <Link to="/goals/new">
              <Text textStyle="button" color="inkBlue">
                Set a goal for {startYear}
              </Text>
            </Link>
          </Stack>
        </Card>
      )}

      {homeGoals.length > 0 && (
        <Stack as="ul" gap="3" m="0" p="0" wrap="wrap">
          {homeGoals.map((goal) => (
            <BandGoal key={goal.id} goal={goal} today={today} />
          ))}
        </Stack>
      )}

      {homeGoals.length === 0 && startYear === null && (
        <Card>
          <Stack direction="column" gap="2" align="flex-start">
            <Text variant="muted">
              {hasAnyGoals
                ? 'No goal is on home. Open a goal and choose Show on home to keep it in front of you.'
                : 'Set a goal to keep the direction you are heading in in front of you.'}
            </Text>
            <Link to={hasAnyGoals ? '/goals' : '/goals/new'}>
              <Text textStyle="button" color="inkBlue">
                {hasAnyGoals ? 'Open Goals' : 'Set a goal'}
              </Text>
            </Link>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
