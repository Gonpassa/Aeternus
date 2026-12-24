import { describe, expect, it } from 'vitest';
import { commitText, stepValue } from './Stepper.utils.ts';

const sets = { min: 1, max: 10, step: 1 };
const pounds = { min: 0, max: 1000, step: 5 };

// A weight steps 5 lb at a time but takes any typed value; sets stay between 1 and 10.
describe('stepValue', () => {
  it('moves one step and stops at the ends', () => {
    expect(stepValue(5, 1, sets)).toBe(6);
    expect(stepValue(10, 1, sets)).toBe(10);
    expect(stepValue(1, -1, sets)).toBe(1);
  });

  it('steps 5 lb from an odd typed weight', () => {
    expect(stepValue(47, 1, pounds)).toBe(52);
    expect(stepValue(47, -1, pounds)).toBe(42);
  });

  it('starts an empty weight at one step on plus and leaves it empty on minus', () => {
    expect(stepValue(null, 1, pounds)).toBe(5);
    expect(stepValue(null, -1, pounds)).toBeNull();
  });
});

describe('commitText', () => {
  it('reads empty as no value only where that is allowed', () => {
    expect(commitText('', { ...pounds, allowEmpty: true })).toBeNull();
    expect(commitText(' ', { ...sets, allowEmpty: false })).toBeUndefined();
  });

  it('keeps a typed number inside the bounds and refuses text', () => {
    expect(commitText('72.5', { ...pounds, allowEmpty: true })).toBe(72.5);
    expect(commitText('40', { ...sets, allowEmpty: false })).toBe(10);
    expect(commitText('-', { ...pounds, allowEmpty: true })).toBeUndefined();
  });
});
