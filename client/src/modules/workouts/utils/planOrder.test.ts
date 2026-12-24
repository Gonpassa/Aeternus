import { describe, expect, it } from 'vitest';
import { moveId } from './planOrder.ts';

// The plan page orders routines and slots with up and down buttons.
describe('moveId', () => {
  it('moves an id one place down', () => {
    expect(moveId([4, 7, 9], 4, 1)).toEqual([7, 4, 9]);
  });

  it('moves an id one place up', () => {
    expect(moveId([4, 7, 9], 9, -1)).toEqual([4, 9, 7]);
  });

  it('returns null at either end', () => {
    expect(moveId([4, 7, 9], 4, -1)).toBeNull();
    expect(moveId([4, 7, 9], 9, 1)).toBeNull();
  });
});
