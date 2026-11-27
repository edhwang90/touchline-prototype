import { describe, expect, it } from 'vitest';
import { creatorsService } from './creatorsService';

const followedAt = async (id: string) =>
  (await creatorsService.getCreators()).find((c) => c.id === id)?.followedAt;

describe('creatorsService on mocks', () => {
  it('follows and unfollows for the user, and following twice keeps the first follow', async () => {
    expect(await followedAt('cr-bulletin')).toBeNull();

    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T10:00:00Z');
    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T11:00:00Z');
    expect(await followedAt('cr-bulletin')).toBe('2026-11-28T10:00:00Z');

    await creatorsService.setFollowedAt('cr-bulletin', null);
    expect(await followedAt('cr-bulletin')).toBeNull();
  });
});
