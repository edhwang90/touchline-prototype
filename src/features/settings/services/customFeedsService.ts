import { z } from 'zod';
import { env } from '@/config/env';
import { isLocalUser, type LocalUserTable, localUserTable } from '@/features/auth';
import { api, toApiError } from '@/lib/axios';
import { supabase } from '@/lib/supabase';
import mockFeed from '../mocks/customFeed.json';
import { customFeedSchema, feedCheckSchema } from '../schemas/newsSource.schema';
import type {
  CustomFeed,
  CustomFeedPatch,
  CustomFeedStory,
  FeedCheck,
} from '../types/settings.types';

// A guest's feeds in this browser (erased with the rest of their data), or the mock admin's in
// memory for the session.
const localFeeds = localUserTable('feeds', customFeedSchema, []);

// An account's feeds stay in this browser too, under its user id, so they outlive signing out.
const accountFeeds = (userId: string): LocalUserTable<CustomFeed> => {
  const key = `touchline.account.${userId}.feeds`;
  return {
    read: () => {
      try {
        const parsed = z
          .array(customFeedSchema)
          .safeParse(JSON.parse(localStorage.getItem(key) ?? '[]'));
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
    write: (rows) => localStorage.setItem(key, JSON.stringify(rows)),
  };
};

const myFeeds = async (): Promise<LocalUserTable<CustomFeed>> => {
  if (isLocalUser()) return localFeeds;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Sign in to keep your own feeds.');
  return accountFeeds(userId);
};

const save = (table: LocalUserTable<CustomFeed>, feeds: CustomFeed[]) => {
  try {
    table.write(feeds);
  } catch {
    throw new Error(
      'This browser blocks site data, so your feeds couldn’t be saved. Allow site data for Touchline and try again.',
    );
  }
};

/**
 * The user's own RSS and Atom feeds. They live in this browser: a guest's and the mock admin's
 * through `localUserTable`, an account's under its user id. read-feed reads them, since browsers
 * can't fetch most feeds themselves.
 */
export const customFeedsService = {
  /** The user's own feeds, oldest first. Data that doesn't parse reads as none. */
  async list(): Promise<CustomFeed[]> {
    return (await myFeeds()).read() ?? [];
  },

  /** Saves a new feed, switched on, and returns it. */
  async add({
    url,
    name,
    rating,
  }: Pick<CustomFeed, 'url' | 'name' | 'rating'>): Promise<CustomFeed> {
    const table = await myFeeds();
    const feed = customFeedSchema.parse({
      id: `custom:${crypto.randomUUID()}`,
      url,
      name,
      rating,
      enabled: true,
      addedAt: new Date().toISOString(),
    });
    save(table, [...(table.read() ?? []), feed]);
    return feed;
  },

  /** Switches, rates or renames one of the user's feeds. */
  async update(id: string, patch: CustomFeedPatch): Promise<void> {
    const table = await myFeeds();
    save(
      table,
      (table.read() ?? []).map((feed) =>
        feed.id === id ? customFeedSchema.parse({ ...feed, ...patch }) : feed,
      ),
    );
  },

  /** Deletes one of the user's feeds from this browser. */
  async remove(id: string): Promise<void> {
    const table = await myFeeds();
    save(
      table,
      (table.read() ?? []).filter((feed) => feed.id !== id),
    );
  },

  /**
   * Reads a feed through the read-feed Edge Function. Throws its message ("The feed answered
   * HTTP 404.") when it can't. On mocks, every URL reads the mock feed, except that one containing
   * "broken" fails the way a 404 does.
   */
  async check(url: string): Promise<FeedCheck> {
    if (env.useMocks) {
      if (url.includes('broken')) throw new Error('The feed answered HTTP 404.');
      return feedCheckSchema.parse(mockFeed);
    }
    let data: unknown;
    try {
      ({ data } = await api.post<unknown>('read-feed', { url }));
    } catch (error) {
      throw toApiError(error);
    }
    return feedCheckSchema.parse(data);
  },

  /** A feed's recent stories about clubs and leagues in the catalog, for Home. */
  async getStories(url: string): Promise<CustomFeedStory[]> {
    return (await customFeedsService.check(url)).stories;
  },
};
