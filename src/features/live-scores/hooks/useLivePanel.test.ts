import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { followTargetFixtures } from '@/features/following';
import { useUiStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { FIXTURE_NOW, matchFixtures } from '../mocks/fixtures';
import type { Match } from '../types/liveScores.types';
import { buildLivePanel, useLivePanel } from './useLivePanel';

const build = (targets = followTargetFixtures) =>
  buildLivePanel(matchFixtures, targets, FIXTURE_NOW);
const names = (matches: { home: { name: string }; away: { name: string } }[]) =>
  matches.map((m) => `${m.home.name} v ${m.away.name}`);
// Aston Villa v Man City pinned, 1–0 just now: a followed league's match no followed club plays in.
const avlPinnedGoal = (targets = followTargetFixtures) =>
  buildLivePanel(
    matchFixtures.map((m) =>
      m.id === 'm-avl-mci' ? { ...m, pinned: true, home: { ...m.home, score: 1 } } : m,
    ),
    targets,
    FIXTURE_NOW,
    { matchId: 'm-avl-mci', before: { home: 0, away: 0 }, receivedAt: FIXTURE_NOW.toISOString() },
  );
// The mock follows, plus Bayern, whose live match isn't pinned and is in a league not followed.
const withBayern = followTargetFixtures.map((t) =>
  t.id === 'ft-bayern' ? { ...t, followedAt: '2026-11-02T10:00:00Z' } : t,
);

describe('buildLivePanel', () => {
  it('puts pinned matches on top and groups the rest of your clubs’ matches by league', () => {
    const panel = build(withBayern);
    expect(names(panel.pinned.following)).toEqual(['Real Madrid v Sevilla', 'Liverpool v Chelsea']);
    expect(panel.followingGroups.map((g) => g.competition)).toEqual(['Bundesliga']);
    expect(names(panel.followingGroups[0]?.matches ?? [])).toEqual(['Bayern v Dortmund']);
    expect(panel.followingCount).toBe(3);
  });

  it('leaves followed leagues’ matches off Followed Clubs', () => {
    // The Premier League is followed, but no followed club plays in its unpinned live matches.
    expect(build().followingGroups).toEqual([]);
  });

  it('shows a pin as a card on each tab that lists its match, and not as a row', () => {
    const panel = avlPinnedGoal();
    expect(names(panel.pinned.all)).toEqual([
      'Real Madrid v Sevilla',
      'Liverpool v Chelsea',
      'Aston Villa v Man City',
    ]);
    expect(names(panel.pinned.following)).toEqual(['Real Madrid v Sevilla', 'Liverpool v Chelsea']);
    expect(panel.allGroups.flatMap((g) => g.matches).some((m) => m.pinned)).toBe(false);
  });

  it('lists live matches in followed leagues only on All matches, in follow order', () => {
    // Unpinned, so every live match is a row in its league.
    const panel = buildLivePanel(
      matchFixtures.map((m) => ({ ...m, pinned: false })),
      followTargetFixtures,
      FIXTURE_NOW,
    );
    expect(panel.allGroups.map((g) => [g.competition, g.followed])).toEqual([
      ['Premier League', true],
      ['La Liga', true],
    ]);
  });

  it('adds a followed club’s live match in a league you don’t follow, with Follow', () => {
    const league = build(withBayern).allGroups.find((g) => g.competition === 'Bundesliga');
    expect(names(league?.matches ?? [])).toEqual(['Bayern v Dortmund']);
    expect(league?.followId).toBe('ft-bundesliga');
  });

  it('marks followed clubs and gives them their crest colour', () => {
    const match = build().pinned.following.find((m) => m.id === 'm-liv-che');
    expect(match?.home).toMatchObject({ followed: true, crest: { code: 'LIV' } });
    expect(match?.away).toMatchObject({ followed: false, crest: { code: 'CHE' } });
    expect(match?.clock).toBe('58′');
  });

  it('shows HT at half time', () => {
    const match = build()
      .allGroups.flatMap((g) => g.matches)
      .find((m) => m.id === 'm-new-tot');
    expect(match?.clock).toBe('HT');
  });

  it('lists followed clubs’ fixtures soonest first, and their results latest first with the outcome', () => {
    const panel = build();
    expect(names(panel.nextUp.following)).toEqual(['Napoli v Real Madrid', 'Liverpool v Bayern']);
    expect(panel.results.following.map((r) => [r.home.name, r.outcome])).toEqual([
      ['Real Madrid', 'W'],
      ['Brentford', 'W'],
    ]);
  });

  it('lists a week and a half ahead in Next up and back in Results, on both tabs', () => {
    const base = matchFixtures.find((m) => m.id === 'm-liv-bay');
    if (!base) throw new Error('no m-liv-bay fixture');
    const inDays = (id: string, days: number, status: Match['status']) => ({
      ...base,
      id,
      status,
      kickoffAt: new Date(FIXTURE_NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString(),
    });
    const panel = buildLivePanel(
      [
        ...matchFixtures,
        inDays('in-10-days', 10, 'scheduled'),
        inDays('in-11-days', 11, 'scheduled'),
        inDays('10-days-ago', -10, 'finished'),
        inDays('11-days-ago', -11, 'finished'),
      ],
      followTargetFixtures,
      FIXTURE_NOW,
    );
    const ids = (list: { id: string }[]) => list.map((m) => m.id);
    for (const tab of ['following', 'all'] as const) {
      expect(ids(panel.nextUp[tab])).toContain('in-10-days');
      expect(ids(panel.nextUp[tab])).not.toContain('in-11-days');
      expect(ids(panel.results[tab])).toContain('10-days-ago');
      expect(ids(panel.results[tab])).not.toContain('11-days-ago');
    }
  });

  it('adds every match in a followed league on All matches, but no other league’s', () => {
    const panel = build();
    expect(names(panel.nextUp.all)).toEqual([
      'Arsenal v Everton',
      'Barcelona v Atlético Madrid',
      'Napoli v Real Madrid',
      'Liverpool v Bayern',
    ]);
    expect(panel.results.all.map((r) => [`${r.home.name} v ${r.away.name}`, r.outcome])).toEqual([
      ['Sevilla v Valencia', null],
      ['Real Madrid v Getafe', 'W'],
      ['Man United v West Ham', null],
      ['Brentford v Liverpool', 'W'],
    ]);
  });

  describe('score updates', () => {
    // Liverpool v Chelsea is 1–1 in the fixtures. Each case sets a new score and what it was before.
    const update = (home: number, away: number, before: { home: number; away: number }) =>
      buildLivePanel(
        matchFixtures.map((m) =>
          m.id === 'm-liv-che'
            ? { ...m, home: { ...m.home, score: home }, away: { ...m.away, score: away } }
            : m,
        ),
        followTargetFixtures,
        FIXTURE_NOW,
        { matchId: 'm-liv-che', before, receivedAt: FIXTURE_NOW.toISOString() },
      ).update;

    it('turns a goal in a followed match into an alert that says what it did', () => {
      expect(update(2, 1, { home: 1, away: 1 })).toMatchObject({
        scorer: 'home',
        summary: 'Liverpool take the lead',
        alert: { following: true, all: true },
      });
      expect(update(3, 1, { home: 2, away: 1 })?.summary).toBe('Liverpool extend the lead');
      expect(update(2, 2, { home: 2, away: 1 })?.summary).toBe('Chelsea equalise');
      expect(update(3, 2, { home: 3, away: 1 })?.summary).toBe('Chelsea pull one back');
    });

    it('does not alert when a goal is taken off', () => {
      expect(update(1, 1, { home: 2, away: 1 })).toMatchObject({
        scorer: null,
        summary: 'Score corrected to 1–1',
        alert: { following: false, all: false },
      });
    });

    it('alerts for a goal in a pinned match only on the tabs that list it', () => {
      expect(avlPinnedGoal().update?.alert).toEqual({ following: false, all: true });
    });

    it('does not alert for matches you don’t follow', () => {
      const panel = buildLivePanel(matchFixtures, followTargetFixtures, FIXTURE_NOW, {
        matchId: 'm-int-juv',
        before: { home: 0, away: 0 },
        receivedAt: FIXTURE_NOW.toISOString(),
      });
      expect(panel.update).toMatchObject({
        scorer: 'home',
        alert: { following: false, all: false },
      });
    });
  });

  it('shows nothing, pins included, when nothing is followed', () => {
    const panel = build(followTargetFixtures.map((t) => ({ ...t, followedAt: null })));
    expect(panel.pinned).toEqual({ following: [], all: [] });
    expect(panel.followingGroups).toEqual([]);
    expect(panel.allGroups).toEqual([]);
    expect(panel.followingCount).toBe(0);
    expect(panel.nextUp).toEqual({ following: [], all: [] });
    expect(panel.results).toEqual({ following: [], all: [] });
  });
});

describe('useLivePanel', () => {
  beforeEach(() => {
    useUiStore.setState({ liveTab: null });
  });

  it('opens on Followed Clubs when a club is followed', async () => {
    const { result } = renderHook(useLivePanel, { wrapper: createQueryWrapper() });
    // Followed clubs' fixtures show once the follows have loaded.
    await waitFor(() => expect(result.current.data.nextUp.following).not.toEqual([]));
    expect(result.current.tab).toBe('following');
  });

  it('opens on All matches when no club is followed, until a tab is picked', async () => {
    guestSession.start(); // A new guest follows nothing.
    const { result } = renderHook(useLivePanel, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.tab).toBe('all'));
    act(() => result.current.setTab('following'));
    expect(result.current.tab).toBe('following');
  });
});
