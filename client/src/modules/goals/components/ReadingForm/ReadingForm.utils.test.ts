import { describe, expect, it } from 'vitest';
import type { Tracker } from '@nee3/shared-types';
import { readingProblem, toReadingRequest } from './ReadingForm.utils.ts';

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

describe('readingProblem', () => {
  it('needs at least one value', () => {
    expect(readingProblem(hips, {})).toBe('Give at least one value.');
  });

  it('refuses half a pair, since one side cannot say which side it is', () => {
    expect(readingProblem(hips, { 10: { value: 24, right: null } })).toBe(
      'Internal rotation needs both sides, or neither.',
    );
  });

  it('accepts a reading that leaves a field out', () => {
    expect(readingProblem(hips, { 11: { value: 3, right: null } })).toBeNull();
  });
});

describe('toReadingRequest', () => {
  it('sends only the fields given, a pair with both sides', () => {
    expect(
      toReadingRequest(
        hips,
        { 10: { value: 24, right: 30 }, 11: { value: null, right: null } },
        '2027-03-14',
      ),
    ).toEqual({
      localDate: '2027-03-14',
      values: [{ fieldId: 10, value: 24, right: 30 }],
    });
  });
});
