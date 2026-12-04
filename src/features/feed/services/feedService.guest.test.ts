import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import type { FakeQuery } from '@/test/fakeSupabase';
import { feedService } from './feedService';
import type { FeedQuery } from '../types/feed.types';

// Mocks off: a guest's feed comes from Supabase's shared tables.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const db = vi.hoisted(() => ({ queries: [] as FakeQuery[] }));
vi.mock('@/lib/supabase', async () => {
  const { createFakeSupabase } = await import('@/test/fakeSupabase');
  const sources = await import('@/features/settings/mocks/newsSources.json');
  const stories = await import('../mocks/stories.json');
  const fake = createFakeSupabase({
    news_sources: sources.default,
    // What Supabase would answer: the rumors from the guest's sources, sorted newest first.
    stories: stories.default
      .filter((s) => s.type === 'rumor')
      .toSorted((a, b) => b.published_at.localeCompare(a.published_at)),
  });
  db.queries = fake.queries;
  return { supabase: fake.supabase };
});

const storiesQuery = () => db.queries.findLast((q) => q.table === 'stories');

/** A feed query for `type` and `about`, newest first with no search unless `rest` says otherwise. */
const feedQuery = (
  type: FeedQuery['type'],
  about: readonly string[],
  rest: Partial<FeedQuery> = {},
): FeedQuery => ({
  type,
  about,
  sort: 'newest',
  search: '',
  since: null,
  before: null,
  excludedSources: [],
  ...rest,
});

describe('feedService for a guest, with mocks off', () => {
  it('asks for stories from the guest’s listed, switched-on sources, and rates them their way', async () => {
    guestSession.start();
    const page = await feedService.getStories(feedQuery('rumor', ['Liverpool']), 0);

    expect(storiesQuery()?.calls).toEqual([
      ['select', '*', { count: 'exact' }],
      [
        'in',
        'source_id',
        [
          'ns-official',
          'ns-official-rm',
          'ns-league',
          'ns-league-ll',
          'ns-beat',
          'ns-paper',
          'ns-blog',
        ],
      ],
      ['or', 'club.in.("Liverpool"),competition.in.("Liverpool")'],
      ['eq', 'type', 'rumor'],
      ['order', 'published_at', { ascending: false }],
      ['range', 0, 9],
    ]);
    expect(page.stories.map((s) => `${s.source.name} ${s.source.rating}`).toSorted()).toEqual([
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);
  });

  it('shows an empty feed, without asking for stories, when every source is off', async () => {
    guestSession.start();
    localStorage.setItem('touchline.guest.sources', '[]');
    const asked = db.queries.length;

    expect(await feedService.getStories(feedQuery('all', ['Liverpool']), 0)).toEqual({
      stories: [],
      total: 0,
      nextOffset: null,
    });
    expect(db.queries.slice(asked).map((q) => q.table)).toEqual(['news_sources']);
  });

  it('asks for stories about any club or league followed, quoting each name', async () => {
    guestSession.start();
    await feedService.getStories(feedQuery('all', ['Manchester United', 'Premier League']), 0);
    expect(storiesQuery()?.calls).toContainEqual([
      'or',
      'club.in.("Manchester United","Premier League"),competition.in.("Manchester United","Premier League")',
    ]);
  });

  it('asks for stories whose headline, club or league holds the search, or from a source so named', async () => {
    guestSession.start();
    await feedService.getStories(feedQuery('all', ['Liverpool'], { search: 'Transfer Blog' }), 0);
    expect(storiesQuery()?.calls).toContainEqual([
      'or',
      'headline.ilike."*Transfer Blog*",club.ilike."*Transfer Blog*",competition.ilike."*Transfer Blog*",source_id.in.("ns-blog")',
    ]);
  });

  it('keeps a search’s commas and brackets literal, and turns wildcards and quotes into _', async () => {
    guestSession.start();
    await feedService.getStories(
      feedQuery('all', ['Liverpool'], { search: 'a, (b) 100% *"\\' }),
      0,
    );
    expect(storiesQuery()?.calls).toContainEqual([
      'or',
      'headline.ilike."*a, (b) 100_ ___*",club.ilike."*a, (b) 100_ ___*",competition.ilike."*a, (b) 100_ ___*"',
    ]);
  });

  it('asks for stories published in the date range: from its start, before its end', async () => {
    guestSession.start();
    const since = '2026-11-25T15:00:00.000Z';
    const before = '2026-11-27T15:00:00.000Z';
    await feedService.getStories(feedQuery('all', ['Liverpool'], { since, before }), 0);
    expect(storiesQuery()?.calls).toContainEqual(['gte', 'published_at', since]);
    expect(storiesQuery()?.calls).toContainEqual(['lt', 'published_at', before]);
  });

  it('asks only for the sources the query doesn’t exclude, and nothing when it excludes all', async () => {
    guestSession.start();
    await feedService.getStories(
      feedQuery('all', ['Liverpool'], { excludedSources: ['Transfer blog', 'Official site'] }),
      0,
    );
    expect(storiesQuery()?.calls).toContainEqual([
      'in',
      'source_id',
      ['ns-league', 'ns-league-ll', 'ns-beat', 'ns-paper'],
    ]);

    const asked = db.queries.length;
    const everything = [
      'Official site',
      'League site',
      'Beat reporter',
      'National paper',
      'Transfer blog',
    ];
    expect(
      (
        await feedService.getStories(
          feedQuery('all', ['Liverpool'], { excludedSources: everything }),
          0,
        )
      ).total,
    ).toBe(0);
    expect(db.queries.slice(asked).map((q) => q.table)).toEqual(['news_sources']);
  });

  it('shows an empty feed, without asking anything, when nothing is followed', async () => {
    guestSession.start();
    const asked = db.queries.length;
    expect((await feedService.getStories(feedQuery('all', []), 0)).total).toBe(0);
    expect(db.queries.length).toBe(asked);
  });
});
