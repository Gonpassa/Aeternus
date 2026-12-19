import { useState } from 'react';
import type {
  CreatePermanentNoteRequest,
  LiteratureNoteWithConnections,
  Topic,
  UpdateLiteratureNoteRequest,
} from '@nee3/shared-types';
import {
  CircleHelpIcon,
  EllipsisIcon,
  Link2Icon,
  PencilIcon,
  QuoteIcon,
  SquarePenIcon,
  Trash2Icon,
} from 'lucide-react';
import { Chip } from '../../../../../atoms/Chip/Chip.tsx';
import { IconButton } from '../../../../../atoms/IconButton/IconButton.tsx';
import { Menu } from '../../../../../atoms/Menu/Menu.tsx';
import { NoteCard } from '../../../../../atoms/NoteCard/NoteCard.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { SubCard } from '../../../../../atoms/SubCard/SubCard.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { Tooltip } from '../../../../../atoms/Tooltip/Tooltip.tsx';
import { formatLocator, literatureNoteHeading } from '../../../utils/noteLabel.ts';
import { NoteConnections } from '../../NoteConnections/NoteConnections.tsx';
import { LinkPanel } from '../../LinkPanel/LinkPanel.tsx';
import { PermanentNoteComposer } from '../../PermanentNoteComposer/PermanentNoteComposer.tsx';
import { useLinkActionsContext } from '../../../LinkActionsContext.tsx';
import { TopicTags } from '../../TopicTags/TopicTags.tsx';
import { cardLocator } from './FiledNote.utils.ts';
import { DeleteNoteDialog } from './DeleteNoteDialog/DeleteNoteDialog.tsx';
import { NoteEdit } from './NoteEdit/NoteEdit.tsx';

export interface FiledNoteProps {
  note: LiteratureNoteWithConnections;
  // The Source's title, which is half of how this note is named in a connection it appears in.
  sourceTitle: string;
  // The Source's Topics, which this note inherits and shows but cannot add to or take off: a
  // Literature note carries no Topics of its own, and anything worth its own Topic is a
  // Permanent note (CONTEXT.md, Topic).
  inheritedTopics: Topic[];
  onCorrect: (input: UpdateLiteratureNoteRequest) => Promise<void>;
  onDelete: () => Promise<void>;
  onWritePermanentNote: (input: CreatePermanentNoteRequest) => Promise<void>;
}

// A filed note is the same card it was written on, which is the point of writing it there:
// nothing is translated between writing and reading (#73). The body keeps the line breaks it
// was typed with - the one piece of structure a plain field carries (ADR 0017) - and the
// author's words stay a slip revealed on demand rather than prose mixed into the user's own.
// Correcting it opens the same card in place rather than a form elsewhere (#83).
export function FiledNote({
  note,
  sourceTitle,
  inheritedTopics,
  onCorrect,
  onDelete,
  onWritePermanentNote,
}: FiledNoteProps) {
  const [excerptShown, setExcerptShown] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [linkPanelOpen, setLinkPanelOpen] = useState(false);
  const { tab, catalogNumber } = cardLocator(note);
  const linkActions = useLinkActionsContext();

  if (correcting) {
    return (
      <>
        <NoteEdit
          note={note}
          onSave={async (input) => {
            await onCorrect(input);
            setCorrecting(false);
          }}
          onCancel={() => setCorrecting(false)}
          onDelete={() => setConfirmingDelete(true)}
        />
        <DeleteNoteDialog
          open={confirmingDelete}
          locator={formatLocator(note)}
          onClose={() => setConfirmingDelete(false)}
          onConfirm={onDelete}
        />
      </>
    );
  }

  return (
    <NoteCard
      // The card splits its Locator across the chip and the position, and the position is
      // decoration to a screen reader. Naming the article with the whole Locator keeps the promise that it
      // reads as one string wherever a note appears (CONTEXT.md, Locator).
      as="article"
      aria-label={formatLocator(note)}
      label={tab}
      catalogNumber={catalogNumber}
      // The accent carries the card's one distinction: rust for a note left as an open
      // question, the quieter moss for one the reader was clear about. The flag is named in
      // words as well, since a colour on its own is not a signal.
      accent={note.openQuestion ? 'rust' : 'moss'}
    >
      <Stack direction="column" gap="3" pt="1">
        {note.openQuestion && (
          // The badge names the flag in words and in an icon: rust on the marker is not a signal
          // on its own.
          <Chip tone="rust" alignSelf="flex-start">
            <CircleHelpIcon size={14} aria-hidden="true" />
            Open question
          </Chip>
        )}
        <Text textStyle="body" color="ink" whiteSpace="pre-wrap">
          {note.body}
        </Text>
        {excerptShown && note.excerpt !== null && (
          <SubCard>
            <Text textStyle="body" color="muted" whiteSpace="pre-wrap">
              {note.excerpt}
            </Text>
          </SubCard>
        )}
        {/* Shown as the Source's, and read-only: the card offers no way to tag itself, because
            a Literature note inherits rather than carries (CONTEXT.md, Topic). */}
        <TopicTags
          topics={inheritedTopics}
          caption="From the Source"
          label="Topics inherited from the Source"
        />

        {/* What the user has built from this reading, which is the payoff: the inbound group
            on a Literature note is the ideas written from it. */}
        <NoteConnections connections={note.connections} noteId={note.id} />

        {/* Quiet, at the foot of the card: a filed note is there to be read, and acting on one
            is the rarer thing. The Link affordance sits on the Literature note itself rather
            than only inside the Permanent note composer: a Link's required reason is the
            smallest unit of the user's own thought, and a Permanent note is what gets written
            when that reason outgrows one line (#67, ADR 0015). So the two are offered side by
            side here. */}
        <Stack align="center" gap="1" borderTopWidth="1px" borderTopColor="line" pt="2">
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
          {linkActions !== null && (
            <Tooltip content="Link to another note">
              <IconButton
                icon={Link2Icon}
                size="sm"
                variant="ghost"
                aria-label="Link to another note"
                aria-expanded={linkPanelOpen}
                onClick={() => {
                  setComposerOpen(false);
                  setLinkPanelOpen(true);
                }}
              />
            </Tooltip>
          )}
          <Tooltip content="Write a Permanent note">
            <IconButton
              icon={SquarePenIcon}
              size="sm"
              variant="ghost"
              aria-label="Write a Permanent note"
              aria-expanded={composerOpen}
              onClick={() => {
                setLinkPanelOpen(false);
                setComposerOpen(true);
              }}
            />
          </Tooltip>
          <Menu
            trigger={
              <IconButton
                icon={EllipsisIcon}
                size="sm"
                variant="ghost"
                aria-label="More about this note"
                ml="auto"
              />
            }
            items={[
              {
                value: 'edit',
                label: 'Edit this note',
                icon: PencilIcon,
                onSelect: () => setCorrecting(true),
              },
              {
                value: 'delete',
                label: 'Delete this note',
                icon: Trash2Icon,
                destructive: true,
                onSelect: () => setConfirmingDelete(true),
              },
            ]}
          />
        </Stack>

        {linkActions !== null && linkPanelOpen && (
          <LinkPanel
            fromNoteId={note.id}
            onLink={linkActions.link}
            onClose={() => setLinkPanelOpen(false)}
          />
        )}

        {/* The composer is opened from the note that prompted the idea, on the reading page,
            because the user's own thinking happens while reading and not only later (#67). */}
        {composerOpen && (
          <PermanentNoteComposer
            targetNoteId={note.id}
            targetLabel={literatureNoteHeading({ sourceTitle, ...note })}
            initialTopicNames={inheritedTopics.map((topic) => topic.name)}
            onWrite={async (input) => {
              await onWritePermanentNote(input);
              setComposerOpen(false);
            }}
            onDiscard={() => setComposerOpen(false)}
          />
        )}
      </Stack>
      <DeleteNoteDialog
        open={confirmingDelete}
        locator={formatLocator(note)}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={onDelete}
      />
    </NoteCard>
  );
}
