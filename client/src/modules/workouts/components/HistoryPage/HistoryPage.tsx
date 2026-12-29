import type { WorkoutHistoryLine } from '@nee3/shared-types';
import { Link } from '@tanstack/react-router';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../../../atoms/PageContainer/PageContainer.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { breakpoints } from '../../../../styling/breakpoints.ts';
import { useMediaQuery } from '../../../../styling/useMediaQuery.ts';
import { useWorkoutHistory } from '../../api/historyHooks.ts';
import { dateText, repsText, weightGroups, weightText } from '../../utils/historyText.ts';

// From 1024 px each exercise is a row of name, weight and reps in three lined-up columns; a line
// done at two weights takes a row per weight, the name on the first.
const ROW_COLUMNS = 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.6fr)';

function DesktopLines({ lines }: { lines: WorkoutHistoryLine[] }) {
  return (
    <Stack as="ul" direction="column" gap="0" m="0" p="0" listStyleType="none">
      {lines.flatMap((line) =>
        weightGroups(line.sets).map((group, index) => (
          <Stack
            as="li"
            key={`${line.exerciseId}-${line.name}-${group.weight}`}
            display="grid"
            gridTemplateColumns={ROW_COLUMNS}
            columnGap="4"
            alignItems="baseline"
            py="2"
            borderTopWidth="1px"
            borderColor="line"
            _first={{ borderTopWidth: '0', pt: '0' }}
          >
            <Text as="span" fontWeight="semibold">
              {index === 0 ? line.name : ''}
            </Text>
            <Text as="span">{weightText(group.weight, line.weightIsEach, line.kind) ?? ''}</Text>
            <Text as="span" variant="muted">
              {repsText(group.sets, line.kind === 'hold' ? ' s' : '')}
            </Text>
          </Stack>
        )),
      )}
    </Stack>
  );
}

// The finished workouts, newest first. Progress only (ADR 0019): no streaks, gaps or counts of
// days since.
export function HistoryPage() {
  const history = useWorkoutHistory();
  const desktop = useMediaQuery(breakpoints.from('lg'));
  return (
    <PageContainer maxW="sm" centered style={desktop ? { maxWidth: '760px' } : undefined}>
      <Stack direction="column" gap="4">
        <Link to="/workouts">‹ Workouts</Link>
        <Heading as="h1" variant="page">
          Past workouts
        </Heading>
        {history.isPending && <LoadingGate />}
        {history.isError && <Text variant="muted">Your past workouts could not be loaded.</Text>}
        {history.data?.length === 0 && (
          <Text variant="muted">Finished workouts will show here.</Text>
        )}
        {history.data?.map((workout) => (
          <Card key={workout.clientId}>
            <Stack direction="column" gap="3">
              <Stack justify="space-between" align="baseline" gap="3">
                <Heading as="h2" variant="card">
                  {workout.routineName ?? 'Workout'}
                </Heading>
                <Text as="span" variant="muted">
                  {dateText(workout.startedAt)}
                </Text>
              </Stack>
              {desktop && <DesktopLines lines={workout.lines} />}
              {!desktop && (
                <Stack as="ul" direction="column" gap="2" m="0" p="0" listStyleType="none">
                  {workout.lines.map((line) => {
                    const groups = weightGroups(line.sets);
                    const single = groups.length === 1 ? groups[0] : undefined;
                    const singleWeight = single
                      ? weightText(single.weight, line.weightIsEach, line.kind)
                      : null;
                    return (
                      <Stack
                        as="li"
                        key={`${line.exerciseId}-${line.name}`}
                        direction="column"
                        gap="0"
                      >
                        <Text as="span" fontWeight="semibold">
                          {line.name}
                          {singleWeight && `, ${singleWeight}`}
                        </Text>
                        <Text as="span" variant="muted">
                          {single
                            ? repsText(line.sets)
                            : groups
                                .map(
                                  (group) =>
                                    `${weightText(group.weight, line.weightIsEach, line.kind)} ${repsText(group.sets)}`,
                                )
                                .join(', ')}
                        </Text>
                      </Stack>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </Card>
        ))}
      </Stack>
    </PageContainer>
  );
}
