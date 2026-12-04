import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { useFeedFiltersStore, useUiStore, type FixturesScope } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { FIXTURE_NOW, matchFixtures } from '../mocks/fixtures';
import { buildFixtures, useFixtures } from './useFixtures';

const build = (hidden: string[] = [], scope: FixturesScope = 'everything') =>
  buildFixtures(matchFixtures, followTargetFixtures, hidden, scope, FIXTURE_NOW, 'UTC');

const teams = (list: { home: { name: string }; away: { name: string } }[]) =>
  list.map((m) => `${m.home.name} v ${m.away.name}`);

describe('buildFixtures', () => {
  it('lists every match in followed leagues and followed clubs’ next and last, in time order', () => {
    const fixtures = build();
    expect(fixtures.canPickScope).toBe(true);
    expect(teams(fixtures.upcoming)).toEqual([
      'Newcastle v Tottenham',
      'Real Madrid v Sevilla',
      'Liverpool v Chelsea',
      'Aston Villa v Man City',
      'Napoli v Real Madrid',
      'PSG v Man City',
      'Liverpool v Bayern',
      'Arsenal v Man United',
      'Chelsea v Leeds',
      'Everton v Liverpool',
      'Valencia v Barcelona',
      'Atlético v Villarreal',
      'Real Madrid v Girona',
    ]);
    expect(fixtures.upcoming.slice(3, 5).map((m) => m.when)).toEqual([
      'Currently underway',
      'in 3 days',
    ]);
    expect(teams(fixtures.results).slice(0, 3)).toEqual([
      'Everton v Wolves',
      'Barcelona v Atlético',
      'Arsenal v Brighton',
    ]);
    expect(fixtures.counts).toEqual({ following: 10, everything: 22 });
    expect(fixtures.caption).toBe(
      'Every match in the leagues you follow, plus the last and next match for your clubs.',
    );
  });

  it('keeps only matches with a followed club on Following', () => {
    const fixtures = build([], 'following');
    expect(teams(fixtures.upcoming)).toEqual([
      'Real Madrid v Sevilla',
      'Liverpool v Chelsea',
      'Napoli v Real Madrid',
      'Liverpool v Bayern',
      'Everton v Liverpool',
      'Real Madrid v Girona',
    ]);
    expect(teams(fixtures.results)).toEqual([
      'Sporting CP v Liverpool',
      'Club Brugge v Real Madrid',
      'Real Madrid v Getafe',
      'Brentford v Liverpool',
    ]);
    expect(fixtures.caption).toBe('Only matches with a club you follow.');
  });

  it('gives a club alone its next match and last result, with no scope to pick', () => {
    const fixtures = build(['Real Madrid', 'Premier League', 'La Liga', 'Champions League']);
    expect(fixtures.canPickScope).toBe(false);
    expect(fixtures.scope).toBe('following');
    expect(teams(fixtures.upcoming)).toEqual(['Liverpool v Chelsea']);
    expect(teams(fixtures.results)).toEqual(['Sporting CP v Liverpool']);
    expect(fixtures.caption).toBe('Last result and next match for Liverpool.');
  });

  it('names the one league the rail shows', () => {
    const fixtures = build(['Liverpool', 'Real Madrid', 'Premier League', 'Champions League']);
    expect(fixtures.caption).toBe('Every La Liga match.');
    expect(fixtures.results.map((m) => m.competition)).toEqual(['La Liga', 'La Liga', 'La Liga']);
  });

  it('lists nothing and says nothing when nothing followed is in play', () => {
    const none = buildFixtures(matchFixtures, [], [], 'everything', FIXTURE_NOW, 'UTC');
    const allHidden = build(followTargetFixtures.map((t) => t.name));
    for (const fixtures of [none, allHidden]) {
      expect(fixtures.caption).toBeNull();
      expect(fixtures.upcoming).toEqual([]);
      expect(fixtures.results).toEqual([]);
    }
  });

  it('gives each side of a result its score and outcome, and marks followed clubs', () => {
    const result = build().results.find((m) => m.id === 'm-bru-rma');
    expect(result?.home).toEqual({ name: 'Club Brugge', followed: false, score: 1, outcome: 'L' });
    expect(result?.away).toEqual({ name: 'Real Madrid', followed: true, score: 2, outcome: 'W' });
  });

  it('lists a match as underway from kick-off, without its score', () => {
    // Napoli v Real Madrid kicked off half an hour ago, though its status still says scheduled.
    const kickedOff = matchFixtures.map((m) =>
      m.id === 'm-nap-rma' ? { ...m, kickoffAt: '2026-11-28T17:00:00Z' } : m,
    );
    const { upcoming } = buildFixtures(
      kickedOff,
      followTargetFixtures,
      [],
      'everything',
      FIXTURE_NOW,
      'UTC',
    );
    const match = (id: string) => upcoming.find((m) => m.id === id);
    expect(match('m-liv-che')?.when).toBe('Currently underway');
    expect(match('m-liv-che')?.home).toEqual({ name: 'Liverpool', followed: true });
    expect(match('m-nap-rma')?.when).toBe('Currently underway');
    expect(match('m-liv-bay')?.when).toBe('in 4 days');
  });
});

describe('useFixtures', () => {
  afterEach(() => {
    useUiStore.setState({ fixturesScope: useUiStore.getInitialState().fixturesScope });
    useFeedFiltersStore.setState({ hidden: [] });
  });

  it('closes Show more when the scope or the rail changes', async () => {
    const { result } = renderHook(useFixtures, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.toggleExpanded('upcoming'));
    expect(result.current.expanded).toEqual({ upcoming: true, results: false });

    act(() => result.current.setScope('everything'));
    expect(result.current.expanded.upcoming).toBe(false);
    act(() => result.current.setScope('following'));
    expect(result.current.expanded.upcoming).toBe(false);

    act(() => result.current.toggleExpanded('results'));
    act(() => useFeedFiltersStore.setState({ hidden: ['Liverpool'] }));
    expect(result.current.expanded.results).toBe(false);
  });
});
