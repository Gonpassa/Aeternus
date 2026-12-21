import { z } from 'zod';
import {
  GOAL_MEASURE_KINDS,
  type CreateGoalRequest,
  type GoalMeasureKind,
  type Goal,
} from '@nee3/shared-types';
import type { SelectOption } from '../../../../atoms/Select/Select.tsx';

// The backend's modules/goals/validation.ts is the authority; these ceilings only answer an
// over-long title as the field is left rather than after a round trip.
export const GOAL_TITLE_MAX = 140;
export const GOAL_WHY_MAX = 1000;

export const SOMEDAY = 'someday';

export const MEASURE_KIND_OPTIONS: SelectOption[] = [
  { value: 'latest', label: 'A latest reading, like longest run' },
  { value: 'total', label: 'A running total, like books read' },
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

const optionalNumber = z.string().trim();
const isNumber = (value: string): boolean => value !== '' && Number.isFinite(Number(value));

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
    planIf: z.string().trim(),
    planThen: z.string().trim(),
    measureName: z.string().trim(),
    measureUnit: z.string().trim(),
    measureKind: z.string(),
    measureStart: optionalNumber,
    measureTarget: optionalNumber,
  })
  .superRefine((values, ctx) => {
    if (Boolean(values.planIf) !== Boolean(values.planThen)) {
      ctx.addIssue({
        code: 'custom',
        path: [values.planIf ? 'planThen' : 'planIf'],
        message: 'A plan needs both its if and its then.',
      });
    }
    const anyMeasure = [
      values.measureName,
      values.measureUnit,
      values.measureStart,
      values.measureTarget,
    ].some(Boolean);
    if (!anyMeasure) return;
    if (!values.measureName) {
      ctx.addIssue({ code: 'custom', path: ['measureName'], message: 'Name what you measure.' });
    }
    if (!values.measureUnit) {
      ctx.addIssue({ code: 'custom', path: ['measureUnit'], message: 'Say the unit, like km.' });
    }
    if (!isNumber(values.measureStart)) {
      ctx.addIssue({ code: 'custom', path: ['measureStart'], message: 'Start needs a number.' });
    }
    if (!isNumber(values.measureTarget)) {
      ctx.addIssue({ code: 'custom', path: ['measureTarget'], message: 'Target needs a number.' });
    } else if (values.measureStart === values.measureTarget) {
      ctx.addIssue({
        code: 'custom',
        path: ['measureTarget'],
        message: 'The target must differ from the start.',
      });
    }
  });

export type GoalFormValues = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const blankGoalValues = (thisYear: number): GoalFormValues => ({
  title: '',
  why: '',
  year: String(thisYear),
  targetDate: '',
  targetName: '',
  planIf: '',
  planThen: '',
  measureName: '',
  measureUnit: '',
  measureKind: 'latest',
  measureStart: '',
  measureTarget: '',
});

export const toGoalFormValues = (goal: Goal): GoalFormValues => ({
  title: goal.title,
  why: goal.why ?? '',
  year: goal.year === null ? SOMEDAY : String(goal.year),
  targetDate: goal.targetDate ?? '',
  targetName: goal.targetName ?? '',
  planIf: goal.planIf ?? '',
  planThen: goal.planThen ?? '',
  measureName: goal.measure?.name ?? '',
  measureUnit: goal.measure?.unit ?? '',
  measureKind: goal.measure?.kind ?? 'latest',
  measureStart: goal.measure ? String(goal.measure.start) : '',
  measureTarget: goal.measure ? String(goal.measure.target) : '',
});

const isMeasureKind = (value: string): value is GoalMeasureKind =>
  (GOAL_MEASURE_KINDS as readonly string[]).includes(value);

// Also the shape of an update: a blank optional field is sent as null, which clears it.
export const toGoalRequest = (values: GoalFormOutput): Omit<CreateGoalRequest, 'milestones'> => ({
  title: values.title,
  why: values.why || null,
  year: values.year === SOMEDAY ? null : Number(values.year),
  targetDate: values.targetDate || null,
  targetName: values.targetDate && values.targetName ? values.targetName : null,
  planIf: values.planIf || null,
  planThen: values.planThen || null,
  measure:
    values.measureName && isMeasureKind(values.measureKind)
      ? {
          name: values.measureName,
          unit: values.measureUnit,
          kind: values.measureKind,
          start: Number(values.measureStart),
          target: Number(values.measureTarget),
        }
      : null,
});
