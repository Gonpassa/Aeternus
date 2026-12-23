import { z } from 'zod';
import {
  GOAL_MEASURE_KINDS,
  TRACKER_FIELD_KINDS,
  type CreateGoalRequest,
  type Goal,
  type GoalMeasureKind,
  type TrackerFieldKind,
} from '@nee3/shared-types';
import type { SelectOption } from '../../../../atoms/Select/Select.tsx';

// Client-side ceilings only: the backend sets no length limit, so these keep a goal's text to
// a size the pages are drawn for.
export const GOAL_TITLE_MAX = 140;
export const GOAL_WHY_MAX = 1000;
export const GOAL_QUOTE_MAX = 500;

export const SOMEDAY = 'someday';

export const PROGRESS_KIND_OPTIONS: SelectOption[] = [
  { value: 'latest', label: 'A latest reading, like longest run' },
  { value: 'total', label: 'A running total, like books read' },
];

export const FIELD_KIND_OPTIONS: SelectOption[] = [
  { value: 'number', label: 'Number with a unit' },
  { value: 'pair', label: 'Left and right pair' },
  { value: 'count', label: 'Count' },
  { value: 'duration', label: 'Duration' },
];

// This year and the three after it, then Someday. An edited goal keeps its own year in the
// list even once it has fallen behind this year.
export const yearOptions = (thisYear: number, goalYear?: number | null): SelectOption[] => {
  const years = Array.from({ length: 4 }, (_, offset) => thisYear + offset);
  if (goalYear != null && !years.includes(goalYear)) years.unshift(goalYear);
  return [
    ...years.map((year) => ({ value: String(year), label: String(year) })),
    { value: SOMEDAY, label: 'Someday' },
  ];
};

const fieldSchema = z.object({
  name: z.string().trim(),
  kind: z.string(),
  unit: z.string().trim(),
  drivesProgress: z.boolean(),
  progressKind: z.string(),
  start: z.number().nullable(),
  target: z.number().nullable(),
});

const trackerSchema = z.object({
  name: z.string().trim(),
  fields: z.array(fieldSchema),
});

const usesUnit = (kind: string): boolean => kind === 'number' || kind === 'pair';

export const goalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'A goal needs a title.')
      .max(GOAL_TITLE_MAX, `A title is at most ${GOAL_TITLE_MAX} characters.`),
    why: z.string().trim().max(GOAL_WHY_MAX, `A why is at most ${GOAL_WHY_MAX} characters.`),
    year: z.string(),
    targetDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Pick a date.'),
    targetName: z.string().trim().max(60, 'A name is at most 60 characters.'),
    quote: z
      .string()
      .trim()
      .max(GOAL_QUOTE_MAX, `A quote is at most ${GOAL_QUOTE_MAX} characters.`),
    trackers: z.array(trackerSchema),
  })
  .superRefine((values, ctx) => {
    values.trackers.forEach((tracker, trackerIndex) => {
      if (!tracker.name) {
        ctx.addIssue({
          code: 'custom',
          path: ['trackers', trackerIndex, 'name'],
          message: 'Name the tracker.',
        });
      }
      if (tracker.fields.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['trackers', trackerIndex, 'name'],
          message: 'A tracker needs a field.',
        });
      }
      tracker.fields.forEach((field, fieldIndex) => {
        const path = ['trackers', trackerIndex, 'fields', fieldIndex];
        if (!field.name) {
          ctx.addIssue({ code: 'custom', path: [...path, 'name'], message: 'Name the field.' });
        }
        if (usesUnit(field.kind) && !field.unit) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'unit'],
            message: 'Say the unit, like km.',
          });
        }
        if (!field.drivesProgress) return;
        if (field.start === null) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'start'],
            message: 'Start needs a number.',
          });
        }
        if (field.target === null) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'target'],
            message: 'Target needs a number.',
          });
        } else if (field.start === field.target) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'target'],
            message: 'The target must differ from the start.',
          });
        }
      });
    });
    const driving = values.trackers.flatMap((tracker) =>
      tracker.fields.filter((field) => field.drivesProgress),
    );
    if (driving.length > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['trackers'],
        message: 'Only one field can drive the progress.',
      });
    }
  });

export type GoalFormValues = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const blankFieldValues = (): GoalFormValues['trackers'][number]['fields'][number] => ({
  name: '',
  kind: 'number',
  unit: '',
  drivesProgress: false,
  progressKind: 'latest',
  start: null,
  target: null,
});

export const blankTrackerValues = (): GoalFormValues['trackers'][number] => ({
  name: '',
  fields: [blankFieldValues()],
});

export const blankGoalValues = (thisYear: number): GoalFormValues => ({
  title: '',
  why: '',
  year: String(thisYear),
  targetDate: '',
  targetName: '',
  quote: '',
  trackers: [],
});

// Trackers a goal already has are kept on its page; the form only adds new ones.
export const toGoalFormValues = (goal: Goal): GoalFormValues => ({
  title: goal.title,
  why: goal.why ?? '',
  year: goal.year === null ? SOMEDAY : String(goal.year),
  targetDate: goal.targetDate ?? '',
  targetName: goal.targetName ?? '',
  quote: goal.quote ?? '',
  trackers: [],
});

const isFieldKind = (value: string): value is TrackerFieldKind =>
  (TRACKER_FIELD_KINDS as readonly string[]).includes(value);

const isProgressKind = (value: string): value is GoalMeasureKind =>
  (GOAL_MEASURE_KINDS as readonly string[]).includes(value);

// Also the shape of an update: a blank optional field is sent as null, which clears it.
export const toGoalRequest = (values: GoalFormOutput): Omit<CreateGoalRequest, 'milestones'> => ({
  title: values.title,
  why: values.why || null,
  year: values.year === SOMEDAY ? null : Number(values.year),
  targetDate: values.targetDate || null,
  targetName: values.targetDate && values.targetName ? values.targetName : null,
  quote: values.quote || null,
  trackers: values.trackers.map((tracker) => ({
    name: tracker.name,
    fields: tracker.fields.flatMap((field) =>
      isFieldKind(field.kind)
        ? [
            {
              name: field.name,
              kind: field.kind,
              unit: usesUnit(field.kind) ? field.unit : null,
              progress:
                field.drivesProgress && isProgressKind(field.progressKind)
                  ? { kind: field.progressKind, start: field.start ?? 0, target: field.target ?? 0 }
                  : null,
            },
          ]
        : [],
    ),
  })),
});
