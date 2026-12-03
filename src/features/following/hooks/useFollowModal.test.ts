import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { useFollowingRail } from './useFollowingRail';
import { useFollowModal } from './useFollowModal';

const useBoth = () => ({ modal: useFollowModal(), rail: useFollowingRail() });

describe('useFollowModal', () => {
  beforeEach(() => {
    useUiStore.setState({ followModalOpen: false });
  });

  it('lists every league before a search, followed ones marked', async () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.suggestions.length).toBeGreaterThan(0));
    expect(result.current.suggestions.map((s) => s.name)).toEqual([
      'Premier League',
      'La Liga',
      'Champions League',
      'Serie A',
      'Bundesliga',
      'Ligue 1',
    ]);
    expect(result.current.suggestions[0]).toEqual({
      id: 'ft-premier-league',
      name: 'Premier League',
      kindLabel: 'League · England',
      followed: true,
    });
  });

  it('searches clubs too, up to five, followed ones marked', async () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.suggestions.length).toBeGreaterThan(0));
    act(() => result.current.setQuery('chelsea'));
    expect(result.current.suggestions[0]).toMatchObject({ name: 'Chelsea', followed: false });
    act(() => result.current.setQuery('liverpool'));
    expect(result.current.suggestions[0]).toMatchObject({ name: 'Liverpool', followed: true });
    act(() => result.current.setQuery('premier league'));
    expect(result.current.suggestions.length).toBeLessThanOrEqual(5);
  });

  it('follows and unfollows from the list', async () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    const serieA = () => result.current.suggestions.find((s) => s.id === 'ft-serie-a');
    await waitFor(() => expect(result.current.suggestions.length).toBeGreaterThan(0));
    act(() => result.current.setQuery('serie a'));
    expect(serieA()?.followed).toBe(false);

    act(() => result.current.follow('ft-serie-a'));
    act(() => result.current.setQuery('serie a'));
    await waitFor(() => expect(serieA()?.followed).toBe(true));
    act(() => result.current.unfollow('ft-serie-a'));
    await waitFor(() => expect(serieA()?.followed).toBe(false));
  });

  it('filters suggestions by name or kind', async () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.suggestions.length).toBeGreaterThan(0));
    act(() => result.current.setQuery('germany'));
    expect(result.current.suggestions.map((s) => s.name)).toEqual(['Bundesliga']);
  });

  it('lists a name match before clubs that only match through their league', async () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.suggestions.length).toBeGreaterThan(0));
    act(() => result.current.setQuery('serie a'));
    expect(result.current.suggestions.map((s) => s.name)).toEqual(['Serie A', 'Napoli']);
  });

  it('opens and closes, clearing the search', () => {
    const { result } = renderHook(useFollowModal, { wrapper: createQueryWrapper() });
    act(() => result.current.open());
    act(() => result.current.setQuery('bay'));
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);
    expect(result.current.query).toBe('');
  });

  it('adds a followed club to the end of the rail', async () => {
    const { result } = renderHook(useBoth, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.rail.items).toHaveLength(5));
    expect(result.current.rail.items.map((i) => i.name)).toEqual([
      'Liverpool',
      'Real Madrid',
      'Premier League',
      'La Liga',
      'Champions League',
    ]);

    act(() => result.current.modal.follow('ft-napoli'));
    await waitFor(() => expect(result.current.rail.items).toHaveLength(6));
    // A new follow shows in the feed straight away.
    expect(result.current.rail.items.at(-1)).toEqual({
      name: 'Napoli',
      crest: { code: 'NA', kind: 'club' },
      isNew: true,
      showing: true,
    });
    expect(result.current.rail.items[0]?.isNew).toBe(false);
    expect(result.current.modal.suggestions.map((s) => s.name)).not.toContain('Napoli');
  });
});
