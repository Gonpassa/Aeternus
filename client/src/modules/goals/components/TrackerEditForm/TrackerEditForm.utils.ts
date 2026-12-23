import { z } from 'zod';
import type { Tracker, UpdateTrackerRequest } from '@nee3/shared-types';

const fieldSchema = z.object({
  fieldId: z.number(),
  kind: z.string(),
  name: z.string().trim(),
  unit: z.string().trim(),
  drivesProgress: z.boolean(),
  progressKind: z.string(),
  start: z.number().nullable(),
  target: z.number().nullable(),
});

const usesUnit = (kind: string): boolean => kind === 'number' || kind === 'pair';

// Mirrors the server: names and units cannot be blank, and a progress start and target must be
// numbers that differ.
export const trackerEditSchema = z
  .object({
    name: z.string().trim().min(1, 'The tracker needs a name.'),
    fields: z.array(fieldSchema),
  })
  .superRefine((values, ctx) => {
    values.fields.forEach((field, index) => {
      const issue = (key: string, message: string) =>
        ctx.addIssue({ code: 'custom', path: ['fields', index, key], message });
      if (!field.name) issue('name', 'A field needs a name.');
      if (usesUnit(field.kind) && !field.unit) issue('unit', 'A unit is needed.');
      if (!field.drivesProgress) return;
      if (field.start === null) issue('start', 'Start needs a number.');
      if (field.target === null) issue('target', 'Target needs a number.');
      if (field.start !== null && field.start === field.target) {
        issue('target', 'The target must differ from the start.');
      }
    });
  });

export type TrackerEditValues = z.infer<typeof trackerEditSchema>;

export const toEditValues = (tracker: Tracker): TrackerEditValues => ({
  name: tracker.name,
  fields: tracker.fields.map((field) => ({
    fieldId: field.id,
    kind: field.kind,
    name: field.name,
    unit: field.unit ?? '',
    drivesProgress: field.progress !== null,
    progressKind: field.progress?.kind ?? 'latest',
    start: field.progress?.start ?? null,
    target: field.progress?.target ?? null,
  })),
});

export const toTrackerRequest = (values: TrackerEditValues): UpdateTrackerRequest => ({
  name: values.name,
  fields: values.fields.map((field) => ({
    id: field.fieldId,
    name: field.name,
    unit: usesUnit(field.kind) ? field.unit : null,
    ...(field.drivesProgress && {
      progress: {
        kind: field.progressKind === 'total' ? ('total' as const) : ('latest' as const),
        start: field.start as number,
        target: field.target as number,
      },
    }),
  })),
});
