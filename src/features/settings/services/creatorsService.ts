import { env } from '@/config/env';
import {
  isLocalUser,
  localAccountTable,
  type LocalUserTable,
  localUserTable,
} from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import creatorRows from '../mocks/creators.json';
import userCreatorRows from '../mocks/userCreators.json';
import {
  creatorSchema,
  localCreatorFollowSchema,
  ownCreatorSchema,
} from '../schemas/creator.schema';
import type { Creator, CreatorResult, OwnCreator } from '../types/settings.types';

type Tables = Database['public']['Tables'];

/** A `creators` directory row as Supabase returns it. */
export type CreatorRow = Tables['creators']['Row'];

/** A `user_creators` row: one user following one creator. */
export type UserCreatorRow = Tables['user_creators']['Row'];

/** A search result to follow, with the clubs and leagues it covers. */
export type CreatorToAdd = CreatorResult & { covers: string[] };

// Copied so creators added on mocks last for the session without touching the JSON module.
const mockDirectory: CreatorRow[] = (creatorRows as CreatorRow[]).map((row) => ({ ...row }));
// A guest's follows in this browser, or the mock admin's in memory for the session.
const follows = localUserTable(
  'creators',
  localCreatorFollowSchema,
  userCreatorRows as UserCreatorRow[],
);
// A guest's own creators in this browser (erased with the rest of their data), or the mock
// admin's in memory for the session.
const localOwn = localUserTable('own-creators', ownCreatorSchema, []);

// An account's own creators stay in this browser too, under its user id, like its own feeds.
const myOwn = async (): Promise<LocalUserTable<OwnCreator>> => {
  if (isLocalUser()) return localOwn;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Sign in to keep your own creators.');
  return localAccountTable(userId, 'own-creators', ownCreatorSchema);
};

const saveOwn = (table: LocalUserTable<OwnCreator>, rows: OwnCreator[]) => {
  try {
    table.write(rows);
  } catch {
    throw new Error(
      'This browser blocks site data, so who you follow couldn’t be saved. Allow site data for Touchline and try again.',
    );
  }
};

/**
 * Up to two initials for an avatar, from the first two words of a name and skipping a leading
 * "The": "The Anfield Wrap" is "AW". A name with no letters or digits gives its first two
 * characters.
 */
export const initialsOf = (name: string): string => {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  const named = words.length > 1 && words[0]?.toLowerCase() === 'the' ? words.slice(1) : words;
  const initials = named
    .slice(0, 2)
    .map((word) => [...word][0])
    .join('');
  // Upper-casing can lengthen a letter ("ß" is "SS"), and avatars hold three at most.
  return (initials || [...name].slice(0, 2).join('')).toUpperCase().slice(0, 3);
};

/** The directory alone, without anyone's follows. */
const getDirectory = async (): Promise<CreatorRow[]> => {
  if (env.useMocks) return mockDirectory;
  const { data, error } = await supabase.from('creators').select('*').order('name');
  if (error) throw error;
  return data;
};

/** Maps a `creators` row (snake_case), and when the user followed them, to a parsed app `Creator`. */
export const toCreator = (row: CreatorRow, followedAt: string | null): Creator => {
  return creatorSchema.parse({
    id: row.id,
    kind: 'catalog',
    feedUrl: row.feed_url,
    name: row.name,
    initials: row.initials,
    platform: row.platform,
    handle: row.handle,
    focus: row.focus,
    about: row.about,
    stat: row.stat,
    freshness: row.freshness,
    foundVia: row.found_via,
    covers: row.covers,
    suggested: row.suggested,
    followedAt,
  });
};

// Parsed when read from storage, so it's mapped as it is.
const fromOwn = (own: OwnCreator): Creator => ({
  id: own.id,
  kind: 'own',
  feedUrl: own.feedUrl,
  name: own.name,
  initials: initialsOf(own.name),
  platform: own.platform,
  handle: own.handle,
  focus: null,
  about: null,
  stat: null,
  freshness: null,
  foundVia: own.platform === 'podcast' ? 'Apple Podcasts' : 'YouTube',
  covers: own.covers,
  suggested: false,
  followedAt: own.followedAt,
});

/**
 * Reads the creators directory with the user's follows, and changes their follows. A guest's and
 * the mock admin's follows are local (see `localUserTable`). The admin's are in Supabase, where
 * RLS limits user_creators to their own rows. A standard user's own creators, followed from
 * search, live in this browser only.
 */
export const creatorsService = {
  /** Every catalog creator, followed or not, then the user's own creators. */
  async getCreators(): Promise<Creator[]> {
    const own = ((await myOwn()).read() ?? []).map(fromOwn);
    if (isLocalUser()) {
      const directory = await getDirectory();
      const mine = follows.read() ?? [];
      return [
        ...directory.map((row) =>
          toCreator(row, mine.find((f) => f.creator_id === row.id)?.followed_at ?? null),
        ),
        ...own,
      ];
    }

    const { data, error } = await supabase
      .from('creators')
      .select('*, user_creators(followed_at)')
      .order('name');
    if (error) throw error;
    return [
      ...data.map((row) => toCreator(row, row.user_creators[0]?.followed_at ?? null)),
      ...own,
    ];
  },

  /**
   * Follows a creator (`followedAt` set) or unfollows them (null). Following again keeps the first.
   * An own creator is followed by being saved, so unfollowing deletes it and following is a no-op.
   */
  async setFollowedAt(id: string, followedAt: string | null): Promise<void> {
    if (id.startsWith('own:')) {
      if (followedAt !== null) return;
      const table = await myOwn();
      saveOwn(
        table,
        (table.read() ?? []).filter((c) => c.id !== id),
      );
      return;
    }

    if (isLocalUser()) {
      const mine = follows.read() ?? [];
      if (followedAt === null) {
        follows.write(mine.filter((f) => f.creator_id !== id));
      } else if (!mine.some((f) => f.creator_id === id)) {
        follows.write([...mine, { creator_id: id, followed_at: followedAt }]);
      }
      return;
    }

    const { error } =
      followedAt === null
        ? await supabase.from('user_creators').delete().eq('creator_id', id)
        : await supabase
            .from('user_creators')
            .upsert(
              { creator_id: id, followed_at: followedAt },
              { onConflict: 'user_id,creator_id', ignoreDuplicates: true },
            );
    if (error) throw error;
  },

  /** Follows a search result in this browser only. Adding a feed already there does nothing. */
  async addOwn(creator: CreatorToAdd): Promise<void> {
    const table = await myOwn();
    const mine = table.read() ?? [];
    if (mine.some((c) => c.feedUrl === creator.feedUrl)) return;
    saveOwn(table, [
      ...mine,
      ownCreatorSchema.parse({
        id: `own:${crypto.randomUUID()}`,
        feedUrl: creator.feedUrl,
        name: creator.name,
        platform: creator.platform,
        handle: creator.handle,
        covers: creator.covers,
        followedAt: new Date().toISOString(),
      }),
    ]);
  },

  /**
   * Adds a search result to the shared catalog for good, and follows it. A feed someone already
   * added is followed instead. RLS refuses the insert for anyone but the admin.
   */
  async addToCatalog(creator: CreatorToAdd): Promise<void> {
    const followedAt = new Date().toISOString();
    // Only the columns the admin's insert grant names: sending any other column is refused.
    const row = {
      name: creator.name,
      initials: initialsOf(creator.name),
      platform: creator.platform,
      handle: creator.handle,
      found_via: creator.foundVia,
      covers: creator.covers,
      feed_url: creator.feedUrl,
    };
    if (env.useMocks) {
      let added = mockDirectory.find((r) => r.feed_url === row.feed_url);
      if (!added) {
        added = {
          ...row,
          id: `cr-added-${mockDirectory.length}`,
          focus: null,
          about: null,
          stat: null,
          freshness: null,
          suggested: true,
        };
        mockDirectory.push(added);
      }
      await creatorsService.setFollowedAt(added.id, followedAt);
      return;
    }

    const inserted = await supabase.from('creators').insert(row).select('id').single();
    // 23505: feed_url is unique, so the feed is in the catalog already. Follow that one.
    if (inserted.error?.code === '23505') {
      const existing = await supabase
        .from('creators')
        .select('id')
        .eq('feed_url', row.feed_url)
        .single();
      if (existing.error) throw existing.error;
      return creatorsService.setFollowedAt(existing.data.id, followedAt);
    }
    if (inserted.error) throw inserted.error;
    await creatorsService.setFollowedAt(inserted.data.id, followedAt);
  },

  /**
   * Adds a podcast feed, channel or profile the admin pasted a link to, and follows it.
   * RLS refuses the directory insert for anyone else.
   */
  async addByLink(link: Pick<Creator, 'name' | 'initials' | 'platform' | 'handle'>): Promise<void> {
    const followedAt = new Date().toISOString();
    if (env.useMocks) {
      const id = `cr-added-${mockDirectory.length}`;
      mockDirectory.push({
        ...link,
        id,
        focus: null,
        about: null,
        stat: null,
        freshness: null,
        found_via: null,
        covers: [],
        suggested: false,
        feed_url: null,
      });
      follows.write([...(follows.read() ?? []), { creator_id: id, followed_at: followedAt }]);
      return;
    }

    const { data, error } = await supabase.from('creators').insert(link).select('id').single();
    if (error) throw error;
    const { error: followError } = await supabase
      .from('user_creators')
      .insert({ creator_id: data.id, followed_at: followedAt });
    if (followError) throw followError;
  },
};
