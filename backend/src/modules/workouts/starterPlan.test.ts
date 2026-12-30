import { starterPlan } from './starterPlan';
import { parsePlanFile } from './validation';

// AETE-90: the starter plan every new account gets must load as a plan file, with no weight set.
describe('starterPlan', () => {
  it('passes parsePlanFile', () => {
    const parsed = parsePlanFile(starterPlan);
    expect(parsed.ok).toBe(true);
  });

  it('sets no weight', () => {
    const weights = starterPlan.routines.flatMap((r) => r.slots.map((s) => s.exercise.weight));
    expect(weights.every((w) => w == null)).toBe(true);
  });
});
