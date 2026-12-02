import { describe, expect, it } from 'vitest';
import { creatorFixtures } from '../mocks/fixtures';
import { buildCreators, creatorSubtitle, creatorVia } from './useCreators';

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

describe('creatorSubtitle', () => {
  it('shows the handle, adding the focus when no club tag says it', () => {
    expect(creatorSubtitle(creator('cr-beat'))).toBe('@beatwriter.example');
    expect(creatorSubtitle(creator('cr-tactics'))).toBe('Tactics Weekly · Match analysis');
  });

  it('shows the reach of someone found by search', () => {
    expect(creatorSubtitle(creator('cr-kop'))).toBe('312 episodes');
  });
});

describe('creatorVia', () => {
  it('names the feed Touchline reads, or that they came from search', () => {
    expect(creatorVia(creator('cr-beat'))).toBe('via public feed');
    expect(creatorVia(creator('cr-tactics'))).toBe('via channel RSS');
    expect(creatorVia(creator('cr-podcast'))).toBe('via RSS');
    expect(creatorVia(creator('cr-kop'))).toBe('added from search');
  });
});
