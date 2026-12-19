import { useRef, useState, type FormEventHandler } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CreateLiteratureNoteRequest } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { NoteCard } from '../../../../atoms/NoteCard/NoteCard.tsx';
import { ChipButton } from '../../../../atoms/Chip/Chip.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { Textarea } from '../../../../atoms/Textarea/Textarea.tsx';
import { ToggleButton } from '../../../../atoms/ToggleButton/ToggleButton.tsx';
import {
  BLANK_CARD,
  literatureNoteSchema,
  toNotePayload,
  type NoteCardOutput,
  type NoteCardValues,
} from '../../utils/literatureNoteForm.ts';
import { LocatorFields } from '../LocatorFields/LocatorFields.tsx';

export interface NoteCaptureProps {
  // The sections this Source's notes already use, most recently used first. They arrive in the
  // reading page's one payload, so offering them costs no round trip (#72).
  sections: string[];
  onFile: (input: CreateLiteratureNoteRequest) => Promise<void>;
}

// The capture form is a blank note card, the object the note becomes (#73): labelled Section and
// Page fields at the top with this Source's recent sections as chips under them (#73 question
// 2), the body as the card face, and the author's exact words as a slip tucked underneath,
// revealed on demand rather than shown as an empty field. Filing it moves the card into the
// stream and hands back a blank with the section still set and the page cleared and focused, so
// the next note costs nothing the user does not have to spend. The card carries one error line
// rather than a message per field, so every field it can be about points at it.
const ERROR_ID = 'note-capture-error';

export function NoteCapture({ sections, onFile }: NoteCaptureProps) {
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NoteCardValues, unknown, NoteCardOutput>({
    // The field opens on the section the last note was filed under: a reader resuming a Source
    // is almost always still in that chapter (#68), and the chips under it change it in one tap.
    defaultValues: { ...BLANK_CARD, section: sections[0] ?? '' },
    resolver: zodResolver(literatureNoteSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });
  // The page is focused by hand rather than through RHF's `setFocus`, which needs a
  // registered DOM ref; every field here binds through `Controller` instead, as ADR 0004's
  // controlled-atom rule requires.
  const positionRef = useRef<HTMLInputElement>(null);
  const [excerptOpen, setExcerptOpen] = useState(false);
  // The field already shows the section it is set to, so offering it again as a chip is a
  // suggestion to do what has been done.
  const currentSection = useWatch({ control, name: 'section' });
  const suggestions = sections.filter((section) => section !== currentSection.trim());

  // One error line for the whole card rather than a message under each field: the card has no
  // field labels to hang them from, and only one of these can be the reason a note was refused.
  const error =
    errors.body?.message ??
    errors.position?.message ??
    errors.section?.message ??
    errors.excerpt?.message;

  const onValid = async (values: NoteCardOutput) => {
    try {
      await onFile(toNotePayload(values));
      // The section stays set and the page is cleared: the reader has moved on a page, not to
      // another chapter. The excerpt slip is tucked away again with the card it belonged to.
      reset({ ...BLANK_CARD, section: values.section });
      setExcerptOpen(false);
      positionRef.current?.focus();
    } catch {
      // Not field-attributable: the global toast interceptor in api/client.ts has already
      // surfaced the failure, and the card keeps what was written.
    }
  };

  return (
    <NoteCard
      as="form"
      // NoteCard's props are typed against its div-rendering default; `as="form"` changes the
      // rendered element at runtime but not the typed handler signature, hence the cast.
      onSubmit={handleSubmit(onValid) as unknown as FormEventHandler<HTMLDivElement>}
      // Ink-blue, not rust: on a filed card rust means a note left as an open question, and a
      // blank card is not a flagged one.
      accent="inkBlue"
      label="New note"
      catalogNumber=""
    >
      <Stack direction="column" gap="3">
        <LocatorFields
          control={control}
          errorId={error ? ERROR_ID : undefined}
          pageRef={positionRef}
          autoFocusPage
        />
        {/* This Source's earlier sections, one tap away: a reader stays in a chapter for
            several notes, and typing it again each time is the friction #73 removed. */}
        {suggestions.length > 0 && (
          <Stack gap="2" wrap="wrap" align="center" aria-label="Recent sections" role="group">
            {suggestions.map((section) => (
              <ChipButton
                key={section}
                onClick={() => setValue('section', section, { shouldValidate: true })}
              >
                {section}
              </ChipButton>
            ))}
          </Stack>
        )}

        <Controller
          control={control}
          name="body"
          render={({ field }) => (
            <Textarea
              ref={field.ref}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-label="Note"
              aria-describedby={error ? ERROR_ID : undefined}
              // The field's guidance copy does the work a toolbar's absence might otherwise
              // raise questions about - there is no rich-text editor here (ADR 0017).
              placeholder="A few sentences on one point, in your own words"
              rows={6}
              resize="vertical"
            />
          )}
        />

        {/* The author's exact words are a slip tucked under the card, revealed on demand
            rather than shown as an empty field (CONTEXT.md, Excerpt). */}
        {excerptOpen ? (
          <Controller
            control={control}
            name="excerpt"
            render={({ field }) => (
              <Textarea
                ref={field.ref}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-label="The author's words"
                aria-describedby={error ? ERROR_ID : undefined}
                placeholder="Their words, exactly as written"
                rows={3}
              />
            )}
          />
        ) : (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            alignSelf="flex-start"
            onClick={() => setExcerptOpen(true)}
          >
            Add the author&apos;s words
          </Button>
        )}

        {error && (
          <Text id={ERROR_ID} variant="formError" role="alert">
            {error}
          </Text>
        )}

        <Stack align="center" justify="space-between" gap="3">
          <Controller
            control={control}
            name="openQuestion"
            render={({ field }) => (
              <ToggleButton type="button" pressed={field.value} onPressedChange={field.onChange}>
                Open question
              </ToggleButton>
            )}
          />
          <Button type="submit" loading={isSubmitting}>
            File it
          </Button>
        </Stack>
      </Stack>
    </NoteCard>
  );
}
