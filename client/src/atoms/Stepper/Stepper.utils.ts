interface Bounds {
  min: number;
  max: number;
  step: number;
  allowEmpty: boolean;
  decimal: boolean;
}

// The value a press of minus or plus lands on. An empty value (null) counts as one step for
// the plus press and stays empty for the minus press, so a weight that is "asked the first
// time" is not turned into a number by reaching for minus. Where empty is allowed, stepping
// down to zero or below empties the value, since zero is not a weight.
export const stepValue = (
  value: number | null,
  direction: -1 | 1,
  { min, max, step, allowEmpty }: Omit<Bounds, 'decimal'>,
): number | null => {
  if (value === null) return direction === 1 ? Math.max(min, step) : null;
  const next = Math.min(max, Math.max(min, value + direction * step));
  return allowEmpty && next <= 0 ? null : next;
};

// What typed text commits to: empty reads as no value, text that is not a number is refused
// (undefined), and a number is held inside the bounds. Without `decimal` it is rounded to a
// whole number; where empty is allowed, zero or less reads as empty.
export const commitText = (
  text: string,
  { min, max, allowEmpty, decimal }: Omit<Bounds, 'step'>,
): number | null | undefined => {
  const trimmed = text.trim();
  if (trimmed === '') return allowEmpty ? null : undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return undefined;
  if (allowEmpty && parsed <= 0) return null;
  const whole = decimal ? parsed : Math.round(parsed);
  return Math.min(max, Math.max(min, whole));
};
