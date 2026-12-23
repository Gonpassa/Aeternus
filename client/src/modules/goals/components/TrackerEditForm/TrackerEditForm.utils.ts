import type { Tracker, TrackerFieldProgress, UpdateTrackerRequest } from '@nee3/shared-types';

export interface FieldEdit {
  name: string;
  unit: string;
  progress: {
    kind: TrackerFieldProgress['kind'];
    start: number | null;
    target: number | null;
  } | null;
}

export type TrackerEdit = { name: string; fields: Record<number, FieldEdit> };

export const editOf = (tracker: Tracker): TrackerEdit => ({
  name: tracker.name,
  fields: Object.fromEntries(
    tracker.fields.map((field) => [
      field.id,
      { name: field.name, unit: field.unit ?? '', progress: field.progress },
    ]),
  ),
});

const needsUnit = (kind: string): boolean => kind === 'number' || kind === 'pair';

// What stops a save, or null. Mirrors the server: names and units cannot be blank, and a
// progress start and target must be numbers that differ.
export const editProblem = (tracker: Tracker, edit: TrackerEdit): string | null => {
  if (edit.name.trim() === '') return 'The tracker needs a name.';
  const problems = tracker.fields.map((field): string | null => {
    const draft = edit.fields[field.id];
    if (!draft || draft.name.trim() === '') return 'Every field needs a name.';
    if (needsUnit(field.kind) && draft.unit.trim() === '') return `${draft.name} needs a unit.`;
    if (!draft.progress) return null;
    const { start, target } = draft.progress;
    if (start === null || target === null) return 'Progress needs a start and a target.';
    return start === target ? 'The target must differ from the start.' : null;
  });
  return problems.find((problem) => problem !== null) ?? null;
};

export const toTrackerRequest = (tracker: Tracker, edit: TrackerEdit): UpdateTrackerRequest => ({
  name: edit.name,
  fields: tracker.fields.map((field) => {
    const draft = edit.fields[field.id] as FieldEdit;
    return {
      id: field.id,
      name: draft.name,
      unit: needsUnit(field.kind) ? draft.unit : null,
      ...(draft.progress && {
        progress: {
          kind: draft.progress.kind,
          start: draft.progress.start as number,
          target: draft.progress.target as number,
        },
      }),
    };
  }),
});
