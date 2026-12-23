// What a form holds for one field while it is typed: `right` is used by a pair alone.
export interface FieldDraft {
  value: number | null;
  right: number | null;
}

export const EMPTY_DRAFT: FieldDraft = { value: null, right: null };
