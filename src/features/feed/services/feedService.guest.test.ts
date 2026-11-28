import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import type { FakeQuery } from '@/test/fakeSupabase';
import { feedService } from './feedService';

// Mocks off: a guest's feed comes from Supabase's shared tables.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const db = vi.hoisted(() => ({ queries: [] as FakeQuery[] }));
vi.mock('@/lib/supabase', async () => {
  const { createFakeSupabase } = await import('@/test/fakeSupabase');
  const sources = await import('@/features/settings/mocks/newsSources.json');
  const stories = await import('../mocks/stories.json');
  const fake = createFakeSupabase({
    news_sources: sources.default,
    // What Supabase would answer: the rumours from the guest's sources, sorted newest first.
    stories: stories.default
      .filter((s) => s.type === 'rumour')
      .toSorted((a, b) => b.published_at.localeCompare(a.published_at)),
  });
  db.queries = fake.queries;
  return { supabase: fake.supabase };
});

const storiesQuery = () => db.queries.findLast((q) => q.table === 'stories');

describe('feedService for a guest, with mocks off', () => {
  it('asks for stories from the guest’s listed, switched-on sources, and rates them their way', async () => {
    guestSession.start();
    const page = await feedService.getStories('rumour', ['Liverpool'], 0);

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
      ['eq', 'type', 'rumour'],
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

    expect(await feedService.getStories('all', ['Liverpool'], 0)).toEqual({
      stories: [],
      total: 0,
      nextOffset: null,
    });
    expect(db.queries.slice(asked).map((q) => q.table)).toEqual(['news_sources']);
  });

  it('asks for stories about any club or league followed, quoting each name', async () => {
    guestSession.start();
    await feedService.getStories('all', ['Manchester United', 'Premier League'], 0);
    expect(storiesQuery()?.calls).toContainEqual([
      'or',
      'club.in.("Manchester United","Premier League"),competition.in.("Manchester United","Premier League")',
    ]);
  });

  it('shows an empty feed, without asking anything, when nothing is followed', async () => {
    guestSession.start();
    const asked = db.queries.length;
    expect((await feedService.getStories('all', [], 0)).total).toBe(0);
    expect(db.queries.length).toBe(asked);
  });
});
