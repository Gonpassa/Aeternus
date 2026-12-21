import { z } from 'zod';
import {
  GOAL_DIRECTIONS,
  type CreateGoalCheckInRequest,
  type GoalDirection,
} from '@nee3/shared-types';

export const DIRECTION_LABELS: Record<GoalDirection, string> = {
  closer: 'Closer',
  held: 'Held',
  drifted: 'Drifted',
};

export const isDirection = (value: string): value is GoalDirection =>
  (GOAL_DIRECTIONS as readonly string[]).includes(value);

// A check-in says something: a line, a number or a direction. The server holds the same rule,
// and says it here first because a check-in cannot be corrected once saved (ADR 0019).
export const checkInSchema = z
  .object({
    note: z.string().trim(),
    value: z.string().trim(),
    direction: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.value && !Number.isFinite(Number(values.value))) {
      ctx.addIssue({
        code: 'custom',
        path: ['value'],
        message: 'The number needs to be a number.',
      });
      return;
    }
    if (!values.note && !values.value && !values.direction) {
      ctx.addIssue({
        code: 'custom',
        path: ['note'],
        message: 'Say a line, give the number or mark a direction.',
      });
    }
  });

export type CheckInFormValues = z.input<typeof checkInSchema>;
export type CheckInFormOutput = z.output<typeof checkInSchema>;

export const toCheckInRequest = (
  values: CheckInFormOutput,
  localDate: string,
): CreateGoalCheckInRequest => ({
  localDate,
  note: values.note || null,
  value: values.value ? Number(values.value) : null,
  direction: isDirection(values.direction) ? values.direction : null,
});
