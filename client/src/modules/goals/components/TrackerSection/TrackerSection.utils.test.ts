import { describe, expect, it } from 'vitest';
import type { TrackerField } from '@nee3/shared-types';
import { describeField } from './TrackerSection.utils.ts';

const field = (overrides: Partial<TrackerField>): TrackerField => ({
  id: 1,
  trackerId: 1,
  name: 'Internal rotation',
  kind: 'pair',
  unit: '°',
  position: 0,
  progress: null,
  ...overrides,
});

describe('describeField', () => {
  it('names a pair with its unit and marks the field that drives progress', () => {
    const driving = field({ progress: { kind: 'latest', start: 15, target: 40 } });
    expect(describeField(driving)).toBe(
      'Internal rotation · left and right pair, ° · drives progress',
    );
  });

  it('names a count without a unit and leaves out the progress mark', () => {
    expect(describeField(field({ name: 'Pull-ups', kind: 'count', unit: null }))).toBe(
      'Pull-ups · count',
    );
  });
});
