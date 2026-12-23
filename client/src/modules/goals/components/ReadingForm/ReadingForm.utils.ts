import { z } from 'zod';
import type { CreateReadingRequest, Tracker, TrackerFieldKind } from '@nee3/shared-types';

const fieldSchema = z.object({
  fieldId: z.number(),
  name: z.string(),
  kind: z.string(),
  value: z.number().nullable(),
  right: z.number().nullable(),
});

// A reading may leave fields out, but it needs one value, and a pair needs both its sides: half
// a pair cannot say which side it is.
export const readingSchema = z
  .object({ date: z.string().min(1, 'Pick a date.'), fields: z.array(fieldSchema) })
  .superRefine((values, ctx) => {
    values.fields.forEach((field, index) => {
      if (field.kind === 'pair' && (field.value === null) !== (field.right === null)) {
        ctx.addIssue({
          code: 'custom',
          path: ['fields', index, 'right'],
          message: `${field.name} needs both sides, or neither.`,
        });
      }
    });
    if (values.fields.every((field) => field.value === null)) {
      ctx.addIssue({ code: 'custom', path: ['fields'], message: 'Give at least one value.' });
    }
  });

export type ReadingFormValues = z.infer<typeof readingSchema>;

export const blankReadingValues = (tracker: Tracker, date: string): ReadingFormValues => ({
  date,
  fields: tracker.fields.map((field) => ({
    fieldId: field.id,
    name: field.name,
    kind: field.kind satisfies TrackerFieldKind,
    value: null,
    right: null,
  })),
});

export const toReadingRequest = (values: ReadingFormValues): CreateReadingRequest => ({
  localDate: values.date,
  values: values.fields.flatMap((field) =>
    field.value === null
      ? []
      : [
          {
            fieldId: field.fieldId,
            value: field.value,
            right: field.kind === 'pair' ? field.right : null,
          },
        ],
  ),
});
