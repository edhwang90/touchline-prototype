import { describe, expect, it } from 'vitest';
import { followingService } from './followingService';

const followed = async () =>
  (await followingService.getTargets()).filter((t) => t.followedAt).map((t) => t.name);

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
});
