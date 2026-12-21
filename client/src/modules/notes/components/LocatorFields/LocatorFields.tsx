import { Controller, type Control } from 'react-hook-form';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import type { NoteCardOutput, NoteCardValues } from '../../utils/literatureNoteForm.ts';

export interface LocatorFieldsProps {
  control: Control<NoteCardValues, unknown, NoteCardOutput>;
  // Points both fields at the card's one error line, which is the only thing naming why a
  // note was refused.
  errorId?: string;
  // Capture also keeps the page input's element, to focus it after filing; the form's own ref
  // stays attached so a refused correction can still move focus here.
  onPageElement?: (element: HTMLInputElement | null) => void;
  autoFocusPage?: boolean;
}

// A note's Locator, written in two labelled fields rather than typed into the card's marker and
// corner (ADR 0018): the section can be a chapter name that is longer than any chip, and
// a visible label says what each field takes without the reader learning the card's anatomy.
// The page field keeps its accessible name "Position", which is what the stored column and
// every message about it call the field; "Page" is the word the reader sees.
export function LocatorFields({
  control,
  errorId,
  onPageElement,
  autoFocusPage = false,
}: LocatorFieldsProps) {
  return (
    <Stack gap="3" align="flex-start">
      <Controller
        control={control}
        name="section"
        render={({ field }) => (
          <FieldLabel flex="2" minW="0">
            <span aria-hidden="true">Section</span>
            <Input
              ref={field.ref}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-label="Section"
              aria-describedby={errorId}
              placeholder="Chapter or heading"
            />
          </FieldLabel>
        )}
      />
      <Controller
        control={control}
        name="position"
        render={({ field }) => (
          <FieldLabel flex="1" minW="0">
            <span aria-hidden="true">Page</span>
            <Input
              ref={(element) => {
                field.ref(element);
                onPageElement?.(element);
              }}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-label="Position"
              aria-describedby={errorId}
              placeholder="42"
              // eslint-disable-next-line jsx-a11y/no-autofocus -- the page is where writing a
              // note starts, and the card exists on the page in order to be written on.
              autoFocus={autoFocusPage}
            />
          </FieldLabel>
        )}
      />
    </Stack>
  );
}
