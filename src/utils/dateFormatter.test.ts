import { describe, expect, it } from 'vitest';
import {
  formatAgo,
  formatDayMonth,
  formatDaysAgo,
  formatKickoff,
  formatLastSeen,
  formatStoryDate,
} from './dateFormatter';

describe('formatStoryDate', () => {
  it('splits a timestamp into a short day and a 24-hour time', () => {
    expect(formatStoryDate('2026-11-28T17:21:00Z', 'UTC')).toEqual({
      day: 'Sat 28 Nov',
      time: '17:21',
    });
  });

  it('pads single-digit hours', () => {
    expect(formatStoryDate('2026-11-24T09:05:00Z', 'UTC').time).toBe('09:05');
  });
});

describe('formatKickoff', () => {
  const now = new Date('2026-11-28T17:30:00Z');

  it('splits a kick-off for the date tile', () => {
    expect(formatKickoff('2026-12-01T21:00:00Z', now, 'UTC')).toEqual({
      weekday: 'Tue',
      day: '1',
      month: 'Dec',
      time: '21:00',
      relative: 'in 3 days',
    });
  });

  it('counts calendar days, not 24-hour spans', () => {
    expect(formatKickoff('2026-11-29T09:00:00Z', now, 'UTC').relative).toBe('tomorrow');
    expect(formatKickoff('2026-11-28T20:00:00Z', now, 'UTC').relative).toBe('today');
  });
});

describe('rumour dates', () => {
  const now = new Date('2026-11-28T17:30:00Z');

  it('shows the last report as a time today, a weekday this week, then a date', () => {
    expect(formatLastSeen('2026-11-28T14:05:00Z', now, 'UTC')).toBe('14:05 today');
    expect(formatLastSeen('2026-11-26T15:50:00Z', now, 'UTC')).toBe('Thu 15:50');
    expect(formatLastSeen('2026-11-12T20:00:00Z', now, 'UTC')).toBe('12 Nov');
  });

  it('says how many calendar days ago something was first reported', () => {
    expect(formatDaysAgo('2026-11-12T20:00:00Z', now, 'UTC')).toBe('16 days ago');
    expect(formatDaysAgo('2026-11-27T23:00:00Z', now, 'UTC')).toBe('yesterday');
    expect(formatDayMonth('2026-11-12T20:00:00Z', 'UTC')).toBe('12 Nov');
  });
});

describe('formatAgo', () => {
  const now = new Date('2026-11-28T17:30:00Z');

  it('says just now for the first minute, then counts minutes', () => {
    expect(formatAgo('2026-11-28T17:29:30Z', now)).toBe('just now');
    expect(formatAgo('2026-11-28T17:25:00Z', now)).toBe('5 minutes ago');
  });
});
