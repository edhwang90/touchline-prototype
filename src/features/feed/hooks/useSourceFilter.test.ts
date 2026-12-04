import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customFeedsService, newsSourcesService } from '@/features/settings';
import { useFeedFiltersStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { useSourceFilter } from './useSourceFilter';

const load = async () => {
  const { result } = renderHook(() => useSourceFilter(), { wrapper: createQueryWrapper() });
  // Followed creators load on their own: wait for the mock admin's podcast too.
  await waitFor(() => {
    expect(result.current.status).toBe('ready');
    expect(result.current.groups.map((g) => g.label)).toContain('Podcasts');
  });
  return result;
};

/** The groups as their headings and source names. */
const shown = (result: Awaited<ReturnType<typeof load>>) =>
  result.current.groups.map((g) => [g.label, g.sources.map((s) => s.name)]);

describe('useSourceFilter', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ excludedSources: [] });
  });

  it('groups the sources the user has on by type, A to Z in each, every name once, all ticked', async () => {
    const result = await load();
    // Two mock sources are called Official site: one entry for both.
    expect(shown(result)).toEqual([
      ['Clubs', ['Official site']],
      ['Leagues', ['League site']],
      ['Newspapers', ['Beat reporter', 'National paper']],
      ['Blogs', ['Transfer blog']],
      ['Podcasts', ['Kop End Weekly']],
    ]);
    expect(result.current.groups.flatMap((g) => g.sources).every((s) => s.checked)).toBe(true);
    expect(result.current).toMatchObject({ allChecked: true, someChecked: false });
  });

  it('lists own feeds under their type, and sources and feeds with none last, under Other', async () => {
    // A catalog source nobody has classified.
    const sources = await newsSourcesService.getSources();
    const getSources = vi
      .spyOn(newsSourcesService, 'getSources')
      .mockResolvedValue(
        sources.map((s) => (s.name === 'Transfer blog' ? { ...s, kind: null } : s)),
      );
    // The mock admin's feeds last for the file, so this test removes what it adds.
    const wire = await customFeedsService.add({
      url: 'https://matchday-wire.example/rss',
      name: 'My wire',
      kind: 'Agency',
      rating: 4,
    });
    // Saved without a type, or as Other.
    const old = await customFeedsService.add({
      url: 'https://old.example/rss',
      name: 'Old feed',
      rating: 3,
    });
    try {
      const result = await load();
      // Own feeds load on their own too.
      await waitFor(() =>
        expect(shown(result)).toEqual([
          ['Clubs', ['Official site']],
          ['Leagues', ['League site']],
          ['Newspapers', ['Beat reporter', 'National paper']],
          ['Agencies', ['My wire']],
          ['Podcasts', ['Kop End Weekly']],
          ['Other', ['Old feed', 'Transfer blog']],
        ]),
      );
    } finally {
      getSources.mockRestore();
      for (const feed of [wire, old]) await customFeedsService.remove(feed.id);
    }
  });

  it('unticks one source, then all, then ticks them all again', async () => {
    const result = await load();
    const count = result.current.groups.flatMap((g) => g.sources).length;
    act(() => result.current.toggle('Transfer blog'));
    expect(useFeedFiltersStore.getState().excludedSources).toEqual(['Transfer blog']);
    expect(result.current).toMatchObject({ allChecked: false, someChecked: true });

    // Some are ticked, so All ticks them all.
    act(() => result.current.toggleAll());
    expect(useFeedFiltersStore.getState().excludedSources).toEqual([]);

    // All are ticked, so All unticks them all.
    act(() => result.current.toggleAll());
    expect(useFeedFiltersStore.getState().excludedSources).toHaveLength(count);
    expect(result.current).toMatchObject({ allChecked: false, someChecked: false });
  });
});
