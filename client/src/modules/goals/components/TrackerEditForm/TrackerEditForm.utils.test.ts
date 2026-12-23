import { describe, expect, it } from 'vitest';
import type { Tracker } from '@nee3/shared-types';
import { toEditValues, toTrackerRequest, trackerEditSchema } from './TrackerEditForm.utils.ts';

const run: Tracker = {
  id: 3,
  goalId: 1,
  name: 'Longest run',
  position: 0,
  readings: [],
  fields: [
    {
      id: 5,
      trackerId: 3,
      name: 'Distance',
      kind: 'number',
      unit: 'km',
      position: 0,
      progress: { kind: 'latest', start: 0, target: 42 },
    },
    { id: 6, trackerId: 3, name: 'Reps', kind: 'count', unit: null, position: 1, progress: null },
  ],
};

const issues = (values: ReturnType<typeof toEditValues>) => {
  const result = trackerEditSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((i) => [i.path.join('.'), i.message]);
};

describe('TrackerEditForm.utils', () => {
  it('starts from what is saved and sends it back unchanged when nothing is edited', () => {
    const values = toEditValues(run);
    expect(issues(values)).toEqual([]);
    expect(toTrackerRequest(values)).toEqual({
      name: 'Longest run',
      fields: [
        { id: 5, name: 'Distance', unit: 'km', progress: { kind: 'latest', start: 0, target: 42 } },
        { id: 6, name: 'Reps', unit: null },
      ],
    });
  });

  it('sends a moved target on the field that drives progress', () => {
    const values = toEditValues(run);
    values.fields[0] = { ...values.fields[0]!, target: 50 };
    expect(toTrackerRequest(values).fields[0]?.progress).toEqual({
      kind: 'latest',
      start: 0,
      target: 50,
    });
  });

  it('puts each problem on the field that has it', () => {
    const values = toEditValues(run);
    values.name = ' ';
    values.fields[0] = { ...values.fields[0]!, unit: '', start: 4, target: 4 };
    expect(issues(values)).toEqual([
      ['name', 'The tracker needs a name.'],
      ['fields.0.unit', 'A unit is needed.'],
      ['fields.0.target', 'The target must differ from the start.'],
    ]);
  });
});
