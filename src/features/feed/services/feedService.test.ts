import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { newsSourcesService } from '@/features/settings';
import { feedService } from './feedService';

const rumourSources = async () =>
  (await feedService.getStories('rumour', null, 0)).stories
    .map((s) => `${s.source.name} ${s.source.rating}`)
    .toSorted();

const source = async (id: string) => {
  const found = (await newsSourcesService.getSources()).find((s) => s.id === id);
  if (!found) throw new Error(`No source ${id}`);
  return found;
};

describe('feedService on mocks', () => {
  it('builds a guest’s feed from the guest’s list, not the admin’s', async () => {
    guestSession.start();
    await newsSourcesService.update('ns-blog', { ...(await source('ns-blog')), rating: 5 });
    await newsSourcesService.update('ns-paper', { ...(await source('ns-paper')), enabled: false });
    expect(await rumourSources()).toEqual([
      'Transfer blog 5',
      'Transfer blog 5',
      'Transfer blog 5',
    ]);

    guestSession.stop();
    expect(await rumourSources()).toEqual([
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);
  });
});
