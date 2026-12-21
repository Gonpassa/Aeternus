import { Link } from '@tanstack/react-router';
import type { Entry } from '@nee3/shared-types';
import { MOOD_DOT_COLOR, MOOD_LABEL } from '../../moodColors.ts';
import { excerpt } from '../../../../utils/textUtils.ts';
import { groupByMonth, dayLabel } from '../../../../utils/dateGrouping.ts';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { Dot } from '../../../../atoms/Dot/Dot.tsx';

export interface EntryTimelineProps {
  entries: Entry[];
}

export function EntryTimeline({ entries }: EntryTimelineProps) {
  const groups = groupByMonth(entries);

  return (
    <Stack direction="column" gap="8">
      {groups.map(([month, monthEntries]) => (
        <Stack key={month} direction="column" gap="0">
          <Chip tone="rust" mb="3" alignSelf="flex-start">
            {month}
          </Chip>
          <Card padding="none" overflow="hidden">
            {monthEntries.map((entry) => (
              <Stack
                asChild
                key={entry.id}
                gap={{ base: '3', md: '4' }}
                px={{ base: '4', md: '5' }}
                py="4"
                borderTopWidth="1px"
                borderColor="line"
                _first={{ borderTopWidth: '0' }}
                _hover={{ bg: 'subtle' }}
                // The month Card clips overflow, so the ring is drawn inside the row.
                _focusVisible={{ bg: 'subtle', outlineOffset: '-2px' }}
              >
                <Link to="/journal/$entryId" params={{ entryId: String(entry.id) }}>
                  <Stack direction="column" align="center" gap="0" minW={{ base: '2.5rem', md: '3rem' }}>
                    <Text textStyle="label" color="muted" fontSize="1.5rem" lineHeight="1">
                      {dayLabel(entry.date)}
                    </Text>
                  </Stack>
                  <Stack direction="column" gap="1" flex="1">
                    <Stack align="center" gap="2">
                      <Dot size="2" color={MOOD_DOT_COLOR[entry.primaryMood]} />
                      <Text textStyle="label" color="muted">
                        {MOOD_LABEL[entry.primaryMood]}
                      </Text>
                    </Stack>
                    <Heading as="h2" variant="card">
                      {entry.title}
                    </Heading>
                    <Text fontFamily="body" color="ink">
                      {excerpt(entry.content, 160)}
                    </Text>
                  </Stack>
                </Link>
              </Stack>
            ))}
          </Card>
        </Stack>
      ))}
    </Stack>
  );
}
