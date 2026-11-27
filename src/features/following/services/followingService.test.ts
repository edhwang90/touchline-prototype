import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { followingService } from './followingService';

const followedBy = async (service: typeof followingService) =>
  (await service.getTargets()).filter((t) => t.followedAt).map((t) => t.name);
const followed = () => followedBy(followingService);

describe('followingService on mocks', () => {
  it('follows and unfollows for the user without touching the catalog', async () => {
    const catalogSize = (await followingService.getTargets()).length;
    expect(await followed()).not.toContain('Chelsea');

    await followingService.follow('ft-chelsea');
    const first = (await followingService.getTargets()).find((t) => t.id === 'ft-chelsea');
    await followingService.follow('ft-chelsea');
    expect((await followingService.getTargets()).find((t) => t.id === 'ft-chelsea')).toEqual(first);
    expect(await followed()).toContain('Chelsea');

    await followingService.unfollow('ft-chelsea');
    expect(await followed()).not.toContain('Chelsea');
    expect(await followingService.getTargets()).toHaveLength(catalogSize);
  });

  it('keeps a guest’s follows in this browser and leaves the mock admin’s alone', async () => {
    const admins = await followed();
    guestSession.start();
    expect(await followed()).toEqual([]);

    await followingService.follow('ft-chelsea');
    await followingService.follow('ft-liverpool');
    await followingService.unfollow('ft-liverpool');
    expect(await followed()).toEqual(['Chelsea']);

    // A fresh copy of the service has nothing in memory, so it reads them from storage.
    vi.resetModules();
    const fresh = await import('./followingService');
    expect(await followedBy(fresh.followingService)).toEqual(['Chelsea']);

    guestSession.stop();
    expect(await followed()).toEqual(admins);
  });
});
