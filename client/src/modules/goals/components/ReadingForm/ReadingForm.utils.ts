import type { CreateReadingRequest, Tracker } from '@nee3/shared-types';
import { EMPTY_DRAFT, type FieldDraft } from '../TrackerFieldInput/TrackerFieldInput.utils.ts';

export type ReadingDrafts = Record<number, FieldDraft>;

export const blankDrafts = (tracker: Tracker): ReadingDrafts =>
  Object.fromEntries(tracker.fields.map((field) => [field.id, EMPTY_DRAFT]));

// A reading may leave fields out, but it needs one value, and a pair needs both its sides: half
// a pair cannot say which side it is.
export const readingProblem = (tracker: Tracker, drafts: ReadingDrafts): string | null => {
  const draftOf = (fieldId: number): FieldDraft => drafts[fieldId] ?? EMPTY_DRAFT;
  const halfPair = tracker.fields.find(
    (field) =>
      field.kind === 'pair' &&
      (draftOf(field.id).value === null) !== (draftOf(field.id).right === null),
  );
  if (halfPair) return `${halfPair.name} needs both sides, or neither.`;
  return tracker.fields.some((field) => draftOf(field.id).value !== null)
    ? null
    : 'Give at least one value.';
};

export const toReadingRequest = (
  tracker: Tracker,
  drafts: ReadingDrafts,
  localDate: string,
): CreateReadingRequest => ({
  localDate,
  values: tracker.fields.flatMap((field) => {
    const draft = drafts[field.id];
    if (!draft || draft.value === null) return [];
    return [
      {
        fieldId: field.id,
        value: draft.value,
        right: field.kind === 'pair' ? draft.right : null,
      },
    ];
  }),
});
