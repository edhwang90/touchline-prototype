import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { creatorFixtures } from '../mocks/fixtures';
import { creatorsService } from '../services/creatorsService';
import { buildCreators, useCreators } from './useCreators';

const creator = (id: string) => {
  const found = creatorFixtures.find((c) => c.id === id);
  if (!found) throw new Error(`No fixture ${id}`);
  return found;
};

describe('buildCreators', () => {
  it('lists who you follow in follow order', () => {
    expect(buildCreators(creatorFixtures.toReversed()).followed.map((c) => c.name)).toEqual([
      'Liverpool beat writer',
      'Tactics analyst',
      'Weekly football podcast',
      'Kop End Weekly',
    ]);
  });

  it('suggests the first four suggestions you don’t follow yet', () => {
    expect(buildCreators(creatorFixtures).suggestions.map((c) => c.name)).toEqual([
      'Merseyside Matchday',
      'Bernabéu Bulletin',
      'Reds reporter',
      'Madrid Tactics Lab',
    ]);
    const following = creatorFixtures.map((c) =>
      c.id === 'cr-bulletin' ? { ...c, followedAt: '2026-11-28T10:00:00Z' } : c,
    );
    expect(buildCreators(following).suggestions.map((c) => c.name)).toEqual([
      'Merseyside Matchday',
      'Reds reporter',
      'Madrid Tactics Lab',
      'Premier League Tactics Hour',
    ]);
  });

  it('suggests no catalog creator whose feed the user follows as their own, and no own creator', () => {
    const own = {
      ...creator('cr-mersey'),
      id: 'own:1',
      kind: 'own' as const,
      followedAt: '2026-11-28T10:00:00Z',
    };
    const unfollowedOwn = { ...creator('cr-redsrep'), id: 'own:2', kind: 'own' as const };
    expect(
      buildCreators([unfollowedOwn, own, ...creatorFixtures]).suggestions.map((c) => c.id),
    ).toEqual(['cr-bulletin', 'cr-redsrep', 'cr-madridlab', 'cr-tacticshour']);
  });
});

describe('useCreators on mocks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    guestSession.stop();
  });

  const render = async () => {
    const hook = renderHook(() => useCreators(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(hook.result.current.status).toBe('ready'));
    return hook.result;
  };
  const row = (hook: Awaited<ReturnType<typeof render>>, name: string) =>
    hook.current.followed.find((c) => c.name === name);
  const fill = (hook: Awaited<ReturnType<typeof render>>, url: string, rating: number) =>
    act(() => {
      hook.current.addFeed.setUrl(url);
      hook.current.addFeed.setRating(rating);
    });

  it('shows each followed creator like a news source row, and switches and rates them', async () => {
    const hook = await render();
    expect(row(hook, 'Weekly football podcast')).toMatchObject({
      kindLabel: 'Podcast',
      detail: 'The Touchline Pod',
      activity: 'Paused',
      enabled: false,
    });
    expect(row(hook, 'Kop End Weekly')).toMatchObject({
      detail: 'https://feeds.example.com/kop-end-weekly',
      rating: 4,
      activity: '',
    });

    act(() => hook.current.setEnabled(row(hook, 'Kop End Weekly')!, false));
    act(() => hook.current.setRating(row(hook, 'Kop End Weekly')!, 2));
    await waitFor(() =>
      expect(row(hook, 'Kop End Weekly')).toMatchObject({ enabled: false, rating: 2 }),
    );

    // Put the mock admin's follow back for the other tests.
    act(() => hook.current.setEnabled(row(hook, 'Kop End Weekly')!, true));
    act(() => hook.current.setRating(row(hook, 'Kop End Weekly')!, 4));
    await waitFor(() => expect(row(hook, 'Kop End Weekly')).toMatchObject({ rating: 4 }));
  });

  it('asks for a link and for stars before checking anything', async () => {
    const resolve = vi.spyOn(creatorsService, 'addOwn');
    const hook = await render();
    act(() => hook.current.addFeed.setUrl('not a link'));
    act(() => hook.current.addFeed.submit());
    expect(hook.current.addFeed.error).toBe('Enter a link that starts with http:// or https://.');

    act(() => hook.current.addFeed.setUrl('https://feeds.example.com/wire'));
    act(() => hook.current.addFeed.submit());
    expect(hook.current.addFeed).toMatchObject({
      error: null,
      ratingError: 'Pick a star rating for the creator.',
      isChecking: false,
    });
    expect(resolve).not.toHaveBeenCalled();
  });

  it('adds a guest’s link in this browser, under the name typed, at the stars picked', async () => {
    guestSession.start();
    const hook = await render();
    fill(hook, 'https://feeds.example.com/wire', 5);
    act(() => hook.current.addFeed.setName('The Wire'));
    act(() => hook.current.addFeed.submit());
    await waitFor(() => expect(row(hook, 'The Wire')).toBeDefined());
    expect(row(hook, 'The Wire')).toMatchObject({
      kind: 'own',
      feedUrl: 'https://feeds.example.com/wire',
      rating: 5,
    });
    // The form empties for the next one.
    expect(hook.current.addFeed).toMatchObject({ url: '', name: '', rating: 0, error: null });

    fill(hook, 'https://feeds.example.com/wire', 3);
    act(() => hook.current.addFeed.submit());
    await waitFor(() =>
      expect(hook.current.addFeed.error).toBe('The Wire is already in who you follow.'),
    );
  });

  it('adds the admin’s link to the catalog, named by its directory, with its stars as the default', async () => {
    // On mocks the signed-in user is the admin.
    const hook = await render();
    fill(hook, 'https://podcasts.apple.com/gb/podcast/the-premier-league-debrief/id1000004', 2);
    act(() => hook.current.addFeed.submit());
    await waitFor(() => expect(row(hook, 'The Premier League Debrief')).toBeDefined());
    expect(row(hook, 'The Premier League Debrief')).toMatchObject({
      kind: 'catalog',
      rating: 2,
      foundVia: null,
    });
    act(() => hook.current.remove(row(hook, 'The Premier League Debrief')!));
    await waitFor(() => expect(row(hook, 'The Premier League Debrief')).toBeUndefined());
  });

  it('follows a catalog creator a link names rather than adding a copy, at the stars picked', async () => {
    guestSession.start();
    const hook = await render();
    fill(hook, 'https://feeds.example.com/kop-end-weekly', 1);
    act(() => hook.current.addFeed.submit());
    await waitFor(() => expect(row(hook, 'Kop End Weekly')).toBeDefined());
    expect(row(hook, 'Kop End Weekly')).toMatchObject({ kind: 'catalog', rating: 1 });
    expect(hook.current.followed.filter((c) => c.kind === 'own')).toEqual([]);
  });
});
