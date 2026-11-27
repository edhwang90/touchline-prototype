import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { creatorsService } from './creatorsService';

const followedAt = async (id: string) =>
  (await creatorsService.getCreators()).find((c) => c.id === id)?.followedAt;

const followedBy = async (service: typeof creatorsService) =>
  (await service.getCreators()).filter((c) => c.followedAt).map((c) => c.id);

describe('creatorsService on mocks', () => {
  it('follows and unfollows for the user, and following twice keeps the first follow', async () => {
    expect(await followedAt('cr-bulletin')).toBeNull();

    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T10:00:00Z');
    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T11:00:00Z');
    expect(await followedAt('cr-bulletin')).toBe('2026-11-28T10:00:00Z');

    await creatorsService.setFollowedAt('cr-bulletin', null);
    expect(await followedAt('cr-bulletin')).toBeNull();
  });

  it('keeps a guest’s follows in this browser and leaves the mock admin’s alone', async () => {
    const admins = await followedBy(creatorsService);
    guestSession.start();
    expect(await followedBy(creatorsService)).toEqual([]);

    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T10:00:00Z');
    await creatorsService.setFollowedAt('cr-beat', '2026-11-28T10:01:00Z');
    await creatorsService.setFollowedAt('cr-beat', null);
    expect(await followedAt('cr-bulletin')).toBe('2026-11-28T10:00:00Z');

    // A fresh copy of the service has nothing in memory, so it reads them from storage.
    vi.resetModules();
    const fresh = await import('./creatorsService');
    expect(await followedBy(fresh.creatorsService)).toEqual(['cr-bulletin']);

    guestSession.stop();
    expect(await followedBy(creatorsService)).toEqual(admins);
  });
});
