import { describe, expect, it } from 'vitest';
import type { Tracker } from '@nee3/shared-types';
import { blankReadingValues, readingSchema, toReadingRequest } from './ReadingForm.utils.ts';

const hips: Tracker = {
  id: 1,
  goalId: 1,
  name: 'Hip rotation',
  position: 0,
  readings: [],
  fields: [
    {
      id: 10,
      trackerId: 1,
      name: 'Internal rotation',
      kind: 'pair',
      unit: '°',
      position: 0,
      progress: null,
    },
    {
      id: 11,
      trackerId: 1,
      name: 'Attempts',
      kind: 'count',
      unit: null,
      position: 1,
      progress: null,
    },
  ],
};

const filled = (first: [number | null, number | null], attempts: number | null) => {
  const values = blankReadingValues(hips, '2027-03-14');
  values.fields[0] = { ...values.fields[0]!, value: first[0], right: first[1] };
  values.fields[1] = { ...values.fields[1]!, value: attempts };
  return values;
};

const issueFor = (values: ReturnType<typeof filled>) => {
  const result = readingSchema.safeParse(values);
  return result.success ? null : result.error.issues.map((i) => [i.path.join('.'), i.message]);
};

describe('readingSchema', () => {
  it('needs at least one value', () => {
    expect(issueFor(filled([null, null], null))).toEqual([['fields', 'Give at least one value.']]);
  });

  it('refuses half a pair on the pair itself, since one side cannot say which side it is', () => {
    expect(issueFor(filled([24, null], null))).toEqual([
      ['fields.0.right', 'Internal rotation needs both sides, or neither.'],
    ]);
  });

  it('accepts a reading that leaves a field out', () => {
    expect(issueFor(filled([null, null], 3))).toBeNull();
  });
});

describe('toReadingRequest', () => {
  it('sends only the fields given, a pair with both sides', () => {
    expect(toReadingRequest(filled([24, 30], null))).toEqual({
      localDate: '2027-03-14',
      values: [{ fieldId: 10, value: 24, right: 30 }],
    });
  });
});
