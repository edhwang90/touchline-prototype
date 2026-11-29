import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store';
import { formatUpdateTime, lastFeedUpdate, useFeedUpdated } from './useFeedUpdated';

afterEach(() => {
  useUiStore.setState({ clock: '24h', timeZone: null });
});

describe('lastFeedUpdate', () => {
  it('rounds down to the last midnight UTC', () => {
    expect(lastFeedUpdate(new Date('2026-11-28T23:59:59Z')).toISOString()).toBe(
      '2026-11-28T00:00:00.000Z',
    );
    expect(lastFeedUpdate(new Date('2026-11-29T00:00:00Z')).toISOString()).toBe(
      '2026-11-29T00:00:00.000Z',
    );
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
    // Midnight UTC lands on :00, :30 or :45 in the device's time zone.
    expect(result.current).toMatch(/^Last updated \d{2}:(00|30|45), once a day$/);

    act(() => useUiStore.setState({ clock: '12h' }));
    expect(result.current).toMatch(/^Last updated \d{2}:(00|30|45) (am|pm), once a day$/);
  });
});
