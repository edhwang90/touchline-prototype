import { describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { FIXTURE_NOW, matchFixtures } from '../mocks/fixtures';
import { buildLivePanel } from './useLivePanel';

const build = (targets = followTargetFixtures) =>
  buildLivePanel(matchFixtures, targets, FIXTURE_NOW);
const names = (matches: { home: { name: string }; away: { name: string } }[]) =>
  matches.map((m) => `${m.home.name} v ${m.away.name}`);

describe('buildLivePanel', () => {
  it('puts pinned matches on top and groups the rest you follow by league', () => {
    const panel = build();
    expect(names(panel.pinned)).toEqual(['Real Madrid v Sevilla', 'Liverpool v Chelsea']);
    expect(panel.followingGroups.map((g) => g.competition)).toEqual(['Premier League']);
    expect(names(panel.followingGroups[0]?.matches ?? [])).toEqual([
      'Aston Villa v Man City',
      'Newcastle v Tottenham',
    ]);
    expect(panel.followingCount).toBe(4);
  });

  it('lists live matches in followed leagues only on All matches, in follow order', () => {
    expect(build().allGroups.map((g) => [g.competition, g.followed])).toEqual([
      ['Premier League', true],
      ['La Liga', true],
    ]);
  });

  it('adds a followed club’s live match in a league you don’t follow, with Follow', () => {
    const targets = followTargetFixtures.map((t) =>
      t.id === 'ft-bayern' ? { ...t, followedAt: '2026-11-02T10:00:00Z' } : t,
    );
    const league = build(targets).allGroups.find((g) => g.competition === 'Bundesliga');
    expect(names(league?.matches ?? [])).toEqual(['Bayern v Dortmund']);
    expect(league?.followId).toBe('ft-bundesliga');
  });

  it('marks followed clubs and gives them their crest colour', () => {
    const match = build().pinned.find((m) => m.id === 'm-liv-che');
    expect(match?.home).toMatchObject({ followed: true, crest: { code: 'LIV' } });
    expect(match?.away).toMatchObject({ followed: false, crest: { code: 'CHE' } });
    expect(match?.clock).toBe('58′');
  });

  it('shows HT at half time', () => {
    const match = build().followingGroups[0]?.matches.find((m) => m.id === 'm-new-tot');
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
        alert: true,
      });
      expect(update(3, 1, { home: 2, away: 1 })?.summary).toBe('Liverpool extend the lead');
      expect(update(2, 2, { home: 2, away: 1 })?.summary).toBe('Chelsea equalise');
      expect(update(3, 2, { home: 3, away: 1 })?.summary).toBe('Chelsea pull one back');
    });

    it('does not alert when a goal is taken off', () => {
      expect(update(1, 1, { home: 2, away: 1 })).toMatchObject({
        scorer: null,
        summary: 'Score corrected to 1–1',
        alert: false,
      });
    });

    it('does not alert for matches you don’t follow', () => {
      const panel = buildLivePanel(matchFixtures, followTargetFixtures, FIXTURE_NOW, {
        matchId: 'm-int-juv',
        before: { home: 0, away: 0 },
        receivedAt: FIXTURE_NOW.toISOString(),
      });
      expect(panel.update).toMatchObject({ scorer: 'home', alert: false });
    });
  });

  it('shows nothing under Following when nothing is followed', () => {
    const panel = build(followTargetFixtures.map((t) => ({ ...t, followedAt: null })));
    expect(panel.followingGroups).toEqual([]);
    expect(panel.followingCount).toBe(2); // the two pinned matches stay
    expect(panel.nextUp).toEqual({ following: [], all: [] });
    expect(panel.results).toEqual({ following: [], all: [] });
  });
});
