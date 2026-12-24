// The value a press of minus or plus lands on. An empty value (null) counts as `min` for the
// plus press and stays empty for the minus press, so a weight that is "asked the first time"
// is not turned into a number by reaching for minus.
export const stepValue = (
  value: number | null,
  direction: -1 | 1,
  { min, max, step }: { min: number; max: number; step: number },
): number | null => {
  if (value === null) return direction === 1 ? Math.max(min, step) : null;
  return Math.min(max, Math.max(min, value + direction * step));
};

// What typed text commits to: empty reads as no value, text that is not a number is refused
// (undefined), and a number is held inside the stepper's bounds.
export const commitText = (
  text: string,
  { min, max, allowEmpty }: { min: number; max: number; allowEmpty: boolean },
): number | null | undefined => {
  const trimmed = text.trim();
  if (trimmed === '') return allowEmpty ? null : undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return undefined;
  return Math.min(max, Math.max(min, parsed));
};
