import { z } from 'zod';
import {
  GOAL_DIRECTIONS,
  type CreateGoalCheckInRequest,
  type GoalDirection,
  type GoalProgressField,
} from '@nee3/shared-types';

export const DIRECTION_LABELS: Record<GoalDirection, string> = {
  closer: 'Closer',
  held: 'Held',
  drifted: 'Drifted',
};

export const isDirection = (value: string): value is GoalDirection =>
  (GOAL_DIRECTIONS as readonly string[]).includes(value);

// A check-in says something: a line, a number or a direction. The server holds the same rule,
// and says it here first because a check-in cannot be corrected once saved (ADR 0019). The
// number is the goal's progress field, which a pair gives as both sides or neither.
export const makeCheckInSchema = (field: GoalProgressField | null) =>
  z
    .object({
      note: z.string().trim(),
      value: z.number().nullable(),
      right: z.number().nullable(),
      direction: z.string(),
    })
    .superRefine((values, ctx) => {
      if (field?.fieldKind === 'pair' && (values.value === null) !== (values.right === null)) {
        ctx.addIssue({
          code: 'custom',
          path: ['value'],
          message: 'Give both sides, or neither.',
        });
        return;
      }
      if (!values.note && values.value === null && !values.direction) {
        ctx.addIssue({
          code: 'custom',
          path: ['note'],
          message: 'Say a line, give the number or mark a direction.',
        });
      }
    });

export type CheckInFormValues = z.input<ReturnType<typeof makeCheckInSchema>>;
export type CheckInFormOutput = z.output<ReturnType<typeof makeCheckInSchema>>;

export const toCheckInRequest = (
  values: CheckInFormOutput,
  localDate: string,
): CreateGoalCheckInRequest => ({
  localDate,
  note: values.note || null,
  reading: values.value === null ? null : { value: values.value, right: values.right },
  direction: isDirection(values.direction) ? values.direction : null,
});
