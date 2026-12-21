import { useState } from 'react';
import type {
  CreateLinkRequest,
  CreatePermanentNoteRequest,
  ReviewQueueNote,
} from '@nee3/shared-types';
import { CircleHelpIcon, Link2Icon, QuoteIcon, SquarePenIcon, ThumbsUpIcon } from 'lucide-react';
import { Button } from '../../../../../atoms/Button/Button.tsx';
import { Chip } from '../../../../../atoms/Chip/Chip.tsx';
import { IconButton } from '../../../../../atoms/IconButton/IconButton.tsx';
import { SubCard } from '../../../../../atoms/SubCard/SubCard.tsx';
import { Tooltip } from '../../../../../atoms/Tooltip/Tooltip.tsx';
import { NoteCard } from '../../../../../atoms/NoteCard/NoteCard.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { formatLocator, literatureNoteHeading } from '../../../utils/noteLabel.ts';
import { LinkPanel } from '../../LinkPanel/LinkPanel.tsx';
import { PermanentNoteComposer } from '../../PermanentNoteComposer/PermanentNoteComposer.tsx';
import { TopicTags } from '../../TopicTags/TopicTags.tsx';

export interface ReviewNoteCardProps {
  queued: ReviewQueueNote;
  // "Nothing of mine here" - a complete and successful outcome, and the one most notes get
  // (ADR 0016). It is one press because it is one thought, not a form.
  onNothingHere: () => Promise<void>;
  // The other two Answers are recorded by their callers once the Link or the Permanent note
  // actually exists, so abandoning either composer records nothing (ADR 0011).
  onLink: (input: CreateLinkRequest) => Promise<void>;
  onWritePermanentNote: (input: CreatePermanentNoteRequest) => Promise<void>;
  onClearOpenQuestion: () => Promise<void>;
}

// One Literature note, handed back as the large card it was written on and labelled by the
// Source it came from, with the one question Review asks: what, if anything, of your own is in
// this (CONTEXT.md, Review). The three Answers sit under it and nothing else does - no
// interval, no next-due date, no pass count, no streak, and nothing that says the note is late
// (ADR 0016).
export function ReviewNoteCard({
  queued,
  onNothingHere,
  onLink,
  onWritePermanentNote,
  onClearOpenQuestion,
}: ReviewNoteCardProps) {
  const { note, sourceTitle, inheritedTopics } = queued;
  const [excerptShown, setExcerptShown] = useState(false);
  const [linkPanelOpen, setLinkPanelOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  // The flag is cleared through the note's own endpoint, and the queue is deliberately not
  // refetched mid-pass, so the card remembers the clearing it just made rather than showing a
  // flag the user has already taken off.
  const [openQuestion, setOpenQuestion] = useState(note.openQuestion);
  const [answering, setAnswering] = useState(false);

  const heading = literatureNoteHeading({ sourceTitle, ...note });

  return (
    <Stack direction="column" gap="4" w="full">
      <NoteCard
        as="article"
        aria-label={heading}
        // The Source labels the card, because that is what the user is being reminded they
        // were reading; the Locator keeps the far end of the header it keeps everywhere else.
        label={sourceTitle}
        catalogNumber={formatLocator(note)}
        accent={openQuestion ? 'rust' : 'moss'}
        minH="18rem"
      >
        <Stack direction="column" gap="4" pt="2">
          {openQuestion && (
            <Stack align="baseline" justify="space-between" gap="3" wrap="wrap">
              <Chip tone="rust">
                <CircleHelpIcon size={14} aria-hidden="true" />
                Open question
              </Chip>
              {/* Orthogonal to the Answers: no Answer resolves an open question, and it is
                  usually settled by later reading rather than here, so clearing it is its own
                  quiet action and does not answer anything (CONTEXT.md, Open question). */}
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={async () => {
                  try {
                    await onClearOpenQuestion();
                    setOpenQuestion(false);
                  } catch {
                    // The global toast interceptor in api/client.ts has already said so, and a
                    // flag that was not cleared stays on the card.
                  }
                }}
              >
                This is settled now
              </Button>
            </Stack>
          )}
          <Text
            textStyle="body"
            fontFamily="ui"
            fontSize="1.1875rem"
            color="ink"
            whiteSpace="pre-wrap"
          >
            {note.body}
          </Text>
          {excerptShown && note.excerpt !== null && (
            <SubCard>
              <Text textStyle="body" color="muted" whiteSpace="pre-wrap">
                {note.excerpt}
              </Text>
            </SubCard>
          )}
          <Stack align="center" justify="space-between" gap="3" wrap="wrap">
            <TopicTags
              topics={inheritedTopics}
              caption="From the Source"
              label="Topics inherited from the Source"
            />
            {note.excerpt !== null && (
              <Tooltip content={excerptShown ? "Hide the author's words" : "The author's words"}>
                <IconButton
                  icon={QuoteIcon}
                  size="sm"
                  variant="ghost"
                  aria-label={excerptShown ? "Hide the author's words" : "The author's words"}
                  aria-expanded={excerptShown}
                  onClick={() => setExcerptShown(!excerptShown)}
                />
              </Tooltip>
            )}
          </Stack>
        </Stack>
      </NoteCard>

      <Stack direction="column" gap="3" w="full">
        <Text variant="eyebrow" color="muted">
          Is anything of yours in this?
        </Text>
        {/* The three Answers, side by side and equally weighted: none of them is the right one
            and none of them is a grade (ADR 0016). */}
        <Stack gap="3" wrap="wrap">
          <Button
            type="button"
            variant="outline"
            loading={answering}
            onClick={async () => {
              setAnswering(true);
              try {
                await onNothingHere();
              } catch {
                // The global toast interceptor in api/client.ts has already surfaced the
                // failure, and the note stays in front of the user, still unanswered.
              } finally {
                setAnswering(false);
              }
            }}
          >
            <ThumbsUpIcon size={16} aria-hidden="true" />
            Nothing of mine here
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setComposerOpen(false);
              setLinkPanelOpen(true);
            }}
          >
            <Link2Icon size={16} aria-hidden="true" />
            Link to another note
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLinkPanelOpen(false);
              setComposerOpen(true);
            }}
          >
            <SquarePenIcon size={16} aria-hidden="true" />
            Write a Permanent note from it
          </Button>
        </Stack>

        {/* The panel and the composer built for the reading page, reused exactly: Review writes
            with nothing of its own, which is why the panel is keyed on the note being linked
            from rather than on a Source (#85). Closing either records no Answer, and the note
            stays due (ADR 0011). */}
        {linkPanelOpen && (
          <LinkPanel fromNoteId={note.id} onLink={onLink} onClose={() => setLinkPanelOpen(false)} />
        )}

        {composerOpen && (
          <PermanentNoteComposer
            targetNoteId={note.id}
            targetLabel={heading}
            initialTopicNames={inheritedTopics.map((topic) => topic.name)}
            onWrite={onWritePermanentNote}
            onDiscard={() => setComposerOpen(false)}
          />
        )}
      </Stack>
    </Stack>
  );
}
