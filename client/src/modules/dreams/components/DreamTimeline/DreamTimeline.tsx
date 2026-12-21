import { Link } from '@tanstack/react-router';
import type { Dream } from '@nee3/shared-types';
import { excerpt } from '../../../../utils/textUtils.ts';
import { groupByMonth, dayLabel } from '../../../../utils/dateGrouping.ts';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';

export interface DreamTimelineProps {
  dreams: Dream[];
}

export function DreamTimeline({ dreams }: DreamTimelineProps) {
  const groups = groupByMonth(dreams);

  return (
    <Stack direction="column" gap="8">
      {groups.map(([month, monthDreams]) => (
        <Stack key={month} direction="column" gap="0">
          <Chip tone="moss" mb="3" alignSelf="flex-start">
            {month}
          </Chip>
          <Card padding="none" overflow="hidden">
            {monthDreams.map((dream) => (
              <Stack
                asChild
                key={dream.id}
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
                <Link to="/dreams/$dreamId" params={{ dreamId: String(dream.id) }}>
                  <Stack direction="column" align="center" gap="0" minW={{ base: '2.5rem', md: '3rem' }}>
                    <Text textStyle="label" color="muted" fontSize="1.5rem" lineHeight="1">
                      {dayLabel(dream.date)}
                    </Text>
                  </Stack>
                  <Text fontFamily="body" color="ink" flex="1">
                    {excerpt(dream.narrative, 160)}
                  </Text>
                </Link>
              </Stack>
            ))}
          </Card>
        </Stack>
      ))}
    </Stack>
  );
}
