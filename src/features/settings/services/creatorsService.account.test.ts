import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreatorToAdd } from './creatorsService';
import { creatorsService } from './creatorsService';

// Mocks off: a signed-in account, with Supabase stood in for by what each test needs.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const db = vi.hoisted(() => ({
  userId: 'user-1' as string | null,
  insertError: null as { code: string } | null,
  inserted: [] as unknown[],
  followed: [] as unknown[],
  updated: [] as unknown[],
}));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: db.userId ? { user: { id: db.userId } } : null } }),
    },
    from: () => ({
      insert: (row: unknown) => {
        db.inserted.push(row);
        const answer = db.insertError
          ? { data: null, error: db.insertError }
          : { data: { id: 'cr-new' }, error: null };
        return { select: () => ({ single: () => Promise.resolve(answer) }) };
      },
      select: () => ({
        eq: () => ({ single: () => Promise.resolve({ data: { id: 'cr-there' }, error: null }) }),
      }),
      upsert: (row: unknown) => {
        db.followed.push(row);
        return Promise.resolve({ error: null });
      },
      update: (patch: unknown) => ({
        eq: (column: string, value: string) => {
          db.updated.push({ patch, [column]: value });
          return Promise.resolve({ error: null });
        },
      }),
    }),
  },
}));

const TACTICS_BOARD: CreatorToAdd = {
  feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCmockTheTacticsBoard000',
  name: 'The Tactics Board',
  platform: 'youtube',
  handle: '@thetacticsboard',
  about: 'Premier League tactics, explained on a whiteboard.',
  stat: '1.2M subscribers',
  freshness: null,
  foundVia: 'YouTube',
  covers: ['Premier League'],
  rating: 5,
};

describe('creatorsService for an account, with mocks off', () => {
  beforeEach(() => {
    db.userId = 'user-1';
    db.insertError = null;
    db.inserted = [];
    db.followed = [];
    db.updated = [];
  });

  it('switches and rates a catalog creator on the account’s own follow', async () => {
    await creatorsService.update('cr-1', { enabled: false });
    await creatorsService.update('cr-1', { rating: 2 });
    expect(db.updated).toEqual([
      { patch: { enabled: false }, creator_id: 'cr-1' },
      { patch: { rating: 2 }, creator_id: 'cr-1' },
    ]);
  });

  it('adds to the catalog only the columns the admin may insert, then follows it', async () => {
    await creatorsService.addToCatalog(TACTICS_BOARD);
    expect(db.inserted).toEqual([
      {
        name: 'The Tactics Board',
        initials: 'TB',
        platform: 'youtube',
        handle: '@thetacticsboard',
        found_via: 'YouTube',
        covers: ['Premier League'],
        feed_url: TACTICS_BOARD.feedUrl,
        // The stars picked when adding become the catalog's default rating.
        default_rating: 5,
      },
    ]);
    expect(db.followed).toEqual([{ creator_id: 'cr-new', followed_at: expect.any(String) }]);
  });

  it('follows the catalog creator that already has the feed', async () => {
    db.insertError = { code: '23505' };
    await creatorsService.addToCatalog(TACTICS_BOARD);
    expect(db.followed).toEqual([{ creator_id: 'cr-there', followed_at: expect.any(String) }]);
  });

  it('passes on any other refusal', async () => {
    db.insertError = { code: '42501' };
    await expect(creatorsService.addToCatalog(TACTICS_BOARD)).rejects.toEqual({ code: '42501' });
    expect(db.followed).toEqual([]);
  });

  it('keeps an account’s own creators in this browser under its user id', async () => {
    await creatorsService.addOwn(TACTICS_BOARD);
    expect(
      JSON.parse(localStorage.getItem('touchline.account.user-1.own-creators') ?? '[]'),
    ).toEqual([expect.objectContaining({ feedUrl: TACTICS_BOARD.feedUrl, platform: 'youtube' })]);
    expect(localStorage.getItem('touchline.guest.own-creators')).toBeNull();

    db.userId = null;
    await expect(creatorsService.addOwn(TACTICS_BOARD)).rejects.toThrow(
      'Sign in to keep your own creators.',
    );
  });
});
