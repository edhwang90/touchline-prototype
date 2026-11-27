import { describe, expect, it } from 'vitest';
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
});
