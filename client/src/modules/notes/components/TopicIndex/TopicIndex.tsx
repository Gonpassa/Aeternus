import { Link } from '@tanstack/react-router';
import type { TopicListEntry } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { EmptyState } from '../EmptyState/EmptyState.tsx';
import { topicCarrierLabel } from '../../utils/topicCarriers.ts';

export interface TopicIndexProps {
  topics: TopicListEntry[];
}

// The whole vocabulary, in the order the server sends it - by name, since a vocabulary is read
// as a list of words rather than ranked. Every Topic is here, the ones nobody carries any more
// included: the word was chosen deliberately, and it leaves the list only when deleted
// (CONTEXT.md, Topic).
export function TopicIndex({ topics }: TopicIndexProps) {
  if (topics.length === 0) {
    return (
      <EmptyState heading="No Topics yet.">
        A Topic is created by typing it on a Source or on a Permanent note - tag a thing only when
        it is about that thing, and this becomes the list of what you read about.
      </EmptyState>
    );
  }

  return (
    <Card as="ul" padding="none" listStyleType="none" aria-label="Topics" overflow="hidden">
      {topics.map((topic) => (
        <Stack
          as="li"
          key={topic.id}
          direction="column"
          borderBottomWidth="1px"
          borderBottomColor="line"
          _last={{ borderBottomWidth: 0 }}
        >
          {/* The whole row is the link: a Topic is a place, and a row in an index is one
              target (#88). The carrier counts sit opposite the name where the row has room, so
              the column of numbers can be read down on its own. */}
          <Stack
            asChild
            direction="row"
            align="baseline"
            justify="space-between"
            wrap="wrap"
            rowGap="1"
            columnGap="4"
            px="4"
            py="3.5"
            _hover={{ bg: 'subtle' }}
          >
            <Link to="/notes/topics/$topicId" params={{ topicId: String(topic.id) }}>
              <Text textStyle="bodyStrong" color="rust">
                {topic.name}
              </Text>
              <Text textStyle="label" color="muted" whiteSpace="nowrap">
                {topicCarrierLabel(topic)}
              </Text>
            </Link>
          </Stack>
        </Stack>
      ))}
    </Card>
  );
}
