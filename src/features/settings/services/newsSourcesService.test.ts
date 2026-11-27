import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { newsSourcesService } from './newsSourcesService';

const source = async (id: string) => {
  const found = (await newsSourcesService.getSources()).find((s) => s.id === id);
  if (!found) throw new Error(`No source ${id}`);
  return found;
};

describe('newsSourcesService on mocks', () => {
  it('keeps switches and ratings in the user’s list, and removing one leaves the catalog alone', async () => {
    const catalogSize = (await newsSourcesService.getSources()).length;
    const paper = await source('ns-paper');
    expect(paper).toMatchObject({ enabled: true, rating: 4, addedAt: '2026-11-01T10:05:00Z' });

    await newsSourcesService.update('ns-paper', {
      enabled: false,
      rating: 1,
      addedAt: paper.addedAt,
    });
    expect(await source('ns-paper')).toMatchObject({ enabled: false, rating: 1 });

    // Removed: back to an unlisted catalog source at its default rating.
    await newsSourcesService.update('ns-paper', { enabled: false, rating: 1, addedAt: null });
    expect(await source('ns-paper')).toMatchObject({ enabled: true, rating: 4, addedAt: null });
    expect(await newsSourcesService.getSources()).toHaveLength(catalogSize);

    await newsSourcesService.update('ns-paper', paper);
    expect(await source('ns-paper')).toEqual(paper);
  });

  it('adds a suggestion to the user’s list', async () => {
    const regional = await source('ns-regional');
    expect(regional.addedAt).toBeNull();

    await newsSourcesService.update('ns-regional', {
      ...regional,
      addedAt: '2026-11-28T12:00:00Z',
    });
    expect(await source('ns-regional')).toMatchObject({
      addedAt: '2026-11-28T12:00:00Z',
      rating: 3,
    });

    await newsSourcesService.update('ns-regional', regional);
  });

  it('starts a guest with the default sources and keeps their list in this browser', async () => {
    const listed = async (service: typeof newsSourcesService) =>
      (await service.getSources())
        .filter((s) => s.addedAt)
        .map((s) => `${s.id} ${s.enabled ? 'on' : 'off'} ${s.rating}`);
    const admins = await listed(newsSourcesService);
    guestSession.start();

    // Exactly the catalog's is_default sources, switched on at their default rating.
    expect(await listed(newsSourcesService)).toEqual([
      'ns-official on 5',
      'ns-official-rm on 5',
      'ns-league on 5',
      'ns-league-ll on 5',
      'ns-beat on 4',
      'ns-paper on 4',
      'ns-blog on 2',
    ]);

    const blog = await source('ns-blog');
    await newsSourcesService.update('ns-blog', { ...blog, enabled: false, rating: 5 });
    await newsSourcesService.update('ns-paper', { ...(await source('ns-paper')), addedAt: null });
    const guests = await listed(newsSourcesService);
    expect(guests).toContain('ns-blog off 5');
    expect(guests).not.toContain('ns-paper on 4');

    // A fresh copy of the service has nothing in memory, so it reads the list from storage.
    vi.resetModules();
    const fresh = await import('./newsSourcesService');
    expect(await listed(fresh.newsSourcesService)).toEqual(guests);

    guestSession.stop();
    expect(await listed(newsSourcesService)).toEqual(admins);
  });
});
