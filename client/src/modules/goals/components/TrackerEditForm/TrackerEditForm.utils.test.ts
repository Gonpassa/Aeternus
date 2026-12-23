import { describe, expect, it } from 'vitest';
import type { Tracker } from '@nee3/shared-types';
import { editOf, editProblem, toTrackerRequest } from './TrackerEditForm.utils.ts';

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

describe('TrackerEditForm.utils', () => {
  it('starts from what is saved and sends it back unchanged when nothing is edited', () => {
    expect(toTrackerRequest(run, editOf(run))).toEqual({
      name: 'Longest run',
      fields: [
        { id: 5, name: 'Distance', unit: 'km', progress: { kind: 'latest', start: 0, target: 42 } },
        { id: 6, name: 'Reps', unit: null },
      ],
    });
  });

  it('sends a moved target on the field that drives progress', () => {
    const edit = editOf(run);
    edit.fields[5] = { ...edit.fields[5]!, progress: { kind: 'latest', start: 0, target: 50 } };
    expect(toTrackerRequest(run, edit).fields[0]?.progress).toEqual({
      kind: 'latest',
      start: 0,
      target: 50,
    });
  });

  it('stops a blank name, a blank unit and a target equal to the start', () => {
    expect(editProblem(run, { ...editOf(run), name: ' ' })).toBe('The tracker needs a name.');
    const noUnit = editOf(run);
    noUnit.fields[5] = { ...noUnit.fields[5]!, unit: '' };
    expect(editProblem(run, noUnit)).toBe('Distance needs a unit.');
    const same = editOf(run);
    same.fields[5] = { ...same.fields[5]!, progress: { kind: 'latest', start: 4, target: 4 } };
    expect(editProblem(run, same)).toBe('The target must differ from the start.');
    expect(editProblem(run, editOf(run))).toBeNull();
  });
});
