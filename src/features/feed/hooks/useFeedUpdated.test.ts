import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store';
import {
  formatUpdateTime,
  lastFeedUpdate,
  nextFeedRefresh,
  useFeedUpdated,
} from './useFeedUpdated';

afterEach(() => {
  useUiStore.setState({ clock: '24h', timeZone: null });
});

describe('lastFeedUpdate', () => {
  it('rounds down to the last quarter hour', () => {
    expect(lastFeedUpdate(new Date('2026-11-28T08:59:59Z')).toISOString()).toBe(
      '2026-11-28T08:45:00.000Z',
    );
    expect(lastFeedUpdate(new Date('2026-11-28T09:00:00Z')).toISOString()).toBe(
      '2026-11-28T09:00:00.000Z',
    );
  });
});

describe('nextFeedRefresh', () => {
  it('lands a minute after the next run, always later than now', () => {
    const next = (iso: string) => nextFeedRefresh(new Date(iso)).toISOString();
    expect(next('2026-11-28T08:59:00Z')).toBe('2026-11-28T09:01:00.000Z');
    expect(next('2026-11-28T09:00:30Z')).toBe('2026-11-28T09:01:00.000Z');
    expect(next('2026-11-28T09:01:00Z')).toBe('2026-11-28T09:16:00.000Z');
    expect(next('2026-11-28T09:10:00Z')).toBe('2026-11-28T09:16:00.000Z');
  });
});

describe('formatUpdateTime', () => {
  it('uses the Appearance clock, with a lowercase am/pm on a 12-hour clock', () => {
    const morning = new Date('2026-11-28T08:45:00Z');
    const afternoon = new Date('2026-11-28T15:00:00Z');
    expect(formatUpdateTime(morning, '24h', 'UTC')).toBe('08:45');
    expect(formatUpdateTime(afternoon, '24h', 'UTC')).toBe('15:00');
    expect(formatUpdateTime(morning, '12h', 'UTC')).toBe('08:45 am');
    expect(formatUpdateTime(afternoon, '12h', 'UTC')).toBe('03:00 pm');
  });

  it('uses the Appearance time zone', () => {
    expect(formatUpdateTime(new Date('2026-11-28T08:45:00Z'), '24h', 'Asia/Tokyo')).toBe('17:45');
  });
});

describe('useFeedUpdated', () => {
  it('says when the feed last updated and how often, following the clock setting', () => {
    const { result } = renderHook(() => useFeedUpdated());
    expect(result.current).toMatch(/^Last updated \d{2}:(00|15|30|45), in 15 minute intervals$/);

    act(() => useUiStore.setState({ clock: '12h' }));
    expect(result.current).toMatch(
      /^Last updated \d{2}:(00|15|30|45) (am|pm), in 15 minute intervals$/,
    );
  });
});
