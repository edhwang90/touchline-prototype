import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { followTargetFixtures } from '@/features/following';
import { useSettingsStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { buildTimeZones } from './useAppearance';
import { buildFollowing, useFollowingSettings } from './useFollowingSettings';

describe('buildFollowing', () => {
  it('lists followed clubs and followed leagues apart, each in follow order', () => {
    const { clubs, competitions } = buildFollowing(followTargetFixtures.toReversed());
    expect(clubs.map((t) => t.name)).toEqual(['Liverpool', 'Real Madrid']);
    expect(competitions.map((t) => t.name)).toEqual([
      'Premier League',
      'La Liga',
      'Champions League',
    ]);
  });

  it('suggests the first four clubs and leagues you don’t follow', () => {
    expect(buildFollowing(followTargetFixtures).suggestions.map((t) => t.name)).toEqual([
      'Chelsea',
      'Arsenal',
      'Napoli',
      'Bayern',
    ]);
  });
});

describe('useFollowingSettings', () => {
  afterEach(() => {
    guestSession.stop();
    useSettingsStore.setState(useSettingsStore.getInitialState());
  });

  it('pages clubs and competitions apart, so more clubs never push competitions off page 1', async () => {
    guestSession.start();
    // A guest who follows six clubs, then three leagues.
    const ids = [
      'ft-liverpool',
      'ft-real-madrid',
      'ft-chelsea',
      'ft-arsenal',
      'ft-napoli',
      'ft-bayern',
      'ft-premier-league',
      'ft-la-liga',
      'ft-champions-league',
    ];
    localStorage.setItem(
      'touchline.guest.follows',
      JSON.stringify(
        ids.map((target_id, i) => ({
          target_id,
          followed_at: `2026-12-01T10:0${i}:00Z`,
        })),
      ),
    );
    const { result } = renderHook(() => useFollowingSettings(), {
      wrapper: createQueryWrapper(),
    });
    await waitFor(() => expect(result.current.total).toBe(9));
    const names = (rows: { name: string }[]) => rows.map((r) => r.name);

    expect(names(result.current.competitions.rows)).toEqual([
      'Premier League',
      'La Liga',
      'Champions League',
    ]);
    expect(result.current.competitions.pagination).toMatchObject({ pageCount: 1, total: 3 });
    expect(result.current.clubs.rows).toHaveLength(5);
    expect(result.current.clubs.pagination).toMatchObject({ page: 0, pageCount: 2, total: 6 });

    act(() => result.current.clubs.setPage(1));
    expect(names(result.current.clubs.rows)).toEqual(['Bayern']);
    // Turning the clubs' page leaves the competitions where they were.
    expect(result.current.competitions.rows).toHaveLength(3);
  });
});

describe('buildTimeZones', () => {
  it('puts the device zone first and doesn’t offer it twice', () => {
    expect(buildTimeZones('America/New_York').map((z) => z.label)).toEqual([
      'America/New_York (your device)',
      'Europe/London',
      'Europe/Madrid',
    ]);
    expect(buildTimeZones('Europe/London')).toEqual([
      { value: '', label: 'Europe/London (your device)' },
      { value: 'Europe/Madrid', label: 'Europe/Madrid' },
    ]);
  });
});
