import { describe, expect, it } from 'vitest';
import { formatStoryDate } from './dateFormatter';

describe('formatStoryDate', () => {
  it('splits a timestamp into a short day and a 24-hour time', () => {
    expect(formatStoryDate('2026-11-28T17:21:00Z', 'UTC')).toEqual({ day: 'Sat 28 Nov', time: '17:21' });
  });

  it('pads single-digit hours', () => {
    expect(formatStoryDate('2026-11-24T09:05:00Z', 'UTC').time).toBe('09:05');
  });
});
