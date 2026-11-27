import { describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { buildTimeZones } from './useAppearance';
import { buildFollowing } from './useFollowingSettings';

describe('buildFollowing', () => {
  it('lists followed clubs, then followed leagues, each in follow order', () => {
    const { followed } = buildFollowing(followTargetFixtures.toReversed());
    expect(followed.map((t) => t.name)).toEqual([
      'Liverpool',
      'Real Madrid',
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
