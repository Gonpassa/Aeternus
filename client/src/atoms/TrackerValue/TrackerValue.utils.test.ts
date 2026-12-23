import { describe, expect, it } from 'vitest';
import { formatDuration, formatTrackerValue } from './TrackerValue.utils.ts';

describe('formatDuration', () => {
  it.each([
    [45, '45 s'],
    [95, '1:35'],
    [3600, '1:00:00'],
    [3725, '1:02:05'],
  ])('reads %s seconds as %s', (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe('formatTrackerValue', () => {
  it('sets a word unit apart from the number and lets a symbol hug it', () => {
    expect(formatTrackerValue('number', 'km', 16)).toBe('16 km');
    expect(formatTrackerValue('number', '°', 24)).toBe('24°');
  });

  it('reads a pair left then right and a count as a bare whole number', () => {
    expect(formatTrackerValue('pair', '°', 24, 30)).toBe('L 24° · R 30°');
    expect(formatTrackerValue('count', null, 12)).toBe('12');
  });

  it('keeps up to two decimals and drops trailing zeros', () => {
    expect(formatTrackerValue('number', 'kg', 72.456)).toBe('72.46 kg');
    expect(formatTrackerValue('number', 'kg', 72.5)).toBe('72.5 kg');
  });
});
