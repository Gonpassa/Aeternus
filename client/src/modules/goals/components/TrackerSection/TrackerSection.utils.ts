import type { TrackerField, TrackerFieldKind } from '@nee3/shared-types';

const KIND_WORDS: Record<TrackerFieldKind, string> = {
  number: 'number',
  pair: 'left and right pair',
  count: 'count',
  duration: 'duration',
};

// A field's line under its tracker's name: what it is, its unit, and whether it drives progress.
export const describeField = (field: TrackerField): string =>
  [
    field.name,
    [KIND_WORDS[field.kind], field.unit].filter(Boolean).join(', '),
    field.progress ? 'drives progress' : null,
  ]
    .filter(Boolean)
    .join(' · ');
