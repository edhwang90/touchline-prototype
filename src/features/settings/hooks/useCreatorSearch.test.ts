import { describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { creatorFixtures } from '../mocks/fixtures';
import type { Discovery } from '../types/settings.types';
import { searchCreators } from './useCreatorSearch';

const search = (discovery: Partial<Discovery> = {}) =>
  searchCreators(creatorFixtures, followTargetFixtures, {
    query: '',
    searched: true,
    platform: 'all',
    club: null,
    ...discovery,
  });
const names = (discovery: Partial<Discovery>) => search(discovery).results.map((c) => c.name);
const counts = (discovery: Partial<Discovery>) =>
  Object.fromEntries(search(discovery).tabs.map((t) => [t.label, t.count]));

describe('searchCreators', () => {
  it('finds a show by any word of its name', () => {
    expect(names({ query: 'kop' })).toEqual(['Kop End Weekly']);
    expect(search({ query: '  Kop ' }).label).toBe('“Kop”');
  });

  it('only searches people found in a directory', () => {
    expect(names({ query: 'beat writer' })).toEqual([]);
  });

  it('needs every word to match, ignoring words like "podcast"', () => {
    // "podcast" narrows nothing: the platform tabs do that.
    expect(names({ query: 'madrid podcast' })).toEqual(['Bernabéu Bulletin', 'Madrid Tactics Lab']);
    expect(names({ query: 'liverpool youtube' })).toEqual(['Merseyside Matchday']);
    expect(names({ query: 'tactics shows' })).toEqual([
      'Madrid Tactics Lab',
      'Premier League Tactics Hour',
      'Red Pass',
    ]);
  });

  it('lists everything for an empty search', () => {
    expect(search().label).toBe('everything you follow');
    expect(search().results).toHaveLength(10);
  });

  it('counts each platform tab after the club filter', () => {
    expect(counts({})).toEqual({
      All: 10,
      Podcasts: 5,
      YouTube: 2,
      Bluesky: 1,
      Mastodon: 1,
      Newsletters: 1,
    });
    expect(counts({ club: 'Liverpool' })).toEqual({
      All: 4,
      Podcasts: 2,
      YouTube: 1,
      Bluesky: 1,
      Mastodon: 0,
      Newsletters: 0,
    });
  });

  it('filters by club, then by the platform tab', () => {
    expect(names({ club: 'Liverpool', platform: 'podcast' })).toEqual([
      'Kop End Weekly',
      'Red Pass',
    ]);
    expect(names({ club: 'La Liga', platform: 'youtube' })).toEqual([]);
  });

  it('offers the followed clubs and leagues someone in the directory covers, in follow order', () => {
    expect(search({ club: 'Real Madrid' }).clubs).toEqual([
      { club: null, label: 'Everything I follow', isPressed: false },
      { club: 'Liverpool', label: 'Liverpool', isPressed: false },
      { club: 'Real Madrid', label: 'Real Madrid', isPressed: true },
      { club: 'Premier League', label: 'Premier League', isPressed: false },
      { club: 'La Liga', label: 'La Liga', isPressed: false },
    ]);
  });
});
