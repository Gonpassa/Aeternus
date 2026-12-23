import type { GoalCheckIn, GoalDirection, GoalMeasure } from '@nee3/shared-types';
import { Dot } from '../../../../atoms/Dot/Dot.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { formatDate } from '../../utils/goalDates.ts';
import { DIRECTION_LABELS } from '../CheckInForm/CheckInForm.utils.ts';

const STRIP_LENGTH = 8;

// Neutral on purpose: drifted is a fact about a stretch, not a grade, so it takes no warning
// colour. Every dot also carries its word, so colour is never the only signal.
const DIRECTION_COLOR: Record<GoalDirection, string> = {
  closer: 'moss',
  held: 'inkBlue',
  drifted: 'muted',
};

// The history, newest first, as saved. The direction strip is the direction mark
// (CONTEXT.md, Goals): the last few marks in the order they happened, oldest first so it reads like a
// timeline. It counts nothing and ties nothing together - no run, no streak (ADR 0019).
export function CheckInHistory({
  checkIns,
  measure,
}: {
  checkIns: GoalCheckIn[];
  measure: GoalMeasure | null;
}) {
  if (checkIns.length === 0) {
    return <Text variant="muted">No check-ins yet.</Text>;
  }

  const marked = checkIns.filter((checkIn) => checkIn.direction !== null).slice(0, STRIP_LENGTH);

  return (
    <Stack direction="column" gap="4">
      {marked.length > 0 && (
        <Stack align="center" gap="2" wrap="wrap" aria-label="Recent directions">
          <Text textStyle="label" color="muted">
            Recent
          </Text>
          {[...marked].reverse().map((checkIn) => {
            const direction = checkIn.direction as GoalDirection;
            return (
              <Dot
                key={checkIn.id}
                size="2.5"
                color={DIRECTION_COLOR[direction]}
                title={DIRECTION_LABELS[direction]}
                aria-hidden={false}
                aria-label={DIRECTION_LABELS[direction]}
                role="img"
              />
            );
          })}
        </Stack>
      )}
      <Stack as="ol" direction="column" gap="4" m="0" p="0">
        {checkIns.map((checkIn) => (
          <Stack as="li" key={checkIn.id} direction="column" gap="1" listStyleType="none">
            <Stack align="center" gap="2" wrap="wrap">
              <Text textStyle="label" color="muted">
                {formatDate(checkIn.localDate)}
              </Text>
              {measure && checkIn.value !== null && (
                <Chip tone="inkBlue">
                  {checkIn.value} {measure.unit}
                </Chip>
              )}
              {checkIn.direction && <Chip>{DIRECTION_LABELS[checkIn.direction]}</Chip>}
            </Stack>
            {checkIn.note && <Text whiteSpace="pre-wrap">{checkIn.note}</Text>}
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
