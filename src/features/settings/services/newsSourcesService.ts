import { env } from '@/config/env';
import { MOCK_USER_ID } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import sourceRows from '../mocks/newsSources.json';
import userSourceRows from '../mocks/userSources.json';
import { newsSourceSchema } from '../schemas/newsSource.schema';
import type { NewsSource, NewsSourcePatch } from '../types/settings.types';

type Tables = Database['public']['Tables'];

/** A `news_sources` catalog row as Supabase returns it. */
export type NewsSourceRow = Tables['news_sources']['Row'];

/** A `user_sources` row: one source in one user's list. */
export type UserSourceRow = Tables['user_sources']['Row'];

// Copied so changes made on mocks last for the session without touching the JSON modules.
const mockCatalog: NewsSourceRow[] = (sourceRows as NewsSourceRow[]).map((row) => ({ ...row }));
let mockMine: UserSourceRow[] = (userSourceRows as UserSourceRow[]).map((row) => ({ ...row }));

/**
 * Maps a catalog row (snake_case), and the user's row for it when they list it, to a parsed app
 * `NewsSource`. A source they don't list shows at the catalog's rating, ready to be added.
 */
export const toNewsSource = (
  row: NewsSourceRow,
  mine: Pick<UserSourceRow, 'enabled' | 'rating' | 'added_at'> | undefined,
): NewsSource => {
  return newsSourceSchema.parse({
    id: row.id,
    name: row.name,
    kind: row.kind,
    url: row.url,
    covers: row.covers,
    enabled: mine?.enabled ?? true,
    rating: mine?.rating ?? row.default_rating,
    storiesThisMonth: row.stories_this_month,
    suggestionReason: row.suggestion_reason,
    addedAt: mine?.added_at ?? null,
  });
};

const findMine = (sourceId: string) =>
  mockMine.find((m) => m.user_id === MOCK_USER_ID && m.source_id === sourceId);

/**
 * Reads the source catalog with the signed-in user's list, and changes their list, in Supabase or
 * in mocks when `VITE_USE_MOCKS=true`. RLS limits user_sources to the signed-in user's rows.
 */
export const newsSourcesService = {
  /** Every catalog source, with the user's switch, rating and added time where they list it. */
  async getSources(): Promise<NewsSource[]> {
    if (env.useMocks) return mockCatalog.map((row) => toNewsSource(row, findMine(row.id)));

    const { data, error } = await supabase
      .from('news_sources')
      .select('*, user_sources(enabled, rating, added_at)')
      .order('name');
    if (error) throw error;
    return data.map((row) => toNewsSource(row, row.user_sources[0]));
  },

  /** Switches, rates, removes (`addedAt: null`) or adds (`addedAt` set) a source in the user's list. */
  async update(id: string, patch: NewsSourcePatch): Promise<void> {
    if (env.useMocks) {
      mockMine = mockMine.filter((m) => !(m.user_id === MOCK_USER_ID && m.source_id === id));
      if (patch.addedAt !== null) {
        mockMine.push({
          user_id: MOCK_USER_ID,
          source_id: id,
          enabled: patch.enabled,
          rating: patch.rating,
          added_at: patch.addedAt,
        });
      }
      return;
    }

    const { error } =
      patch.addedAt === null
        ? await supabase.from('user_sources').delete().eq('source_id', id)
        : await supabase
            .from('user_sources')
            .upsert(
              {
                source_id: id,
                enabled: patch.enabled,
                rating: patch.rating,
                added_at: patch.addedAt,
              },
              { onConflict: 'user_id,source_id' },
            );
    if (error) throw error;
  },

  /**
   * Adds a feed the admin pasted to the catalog and to their list, switched on with 3 stars.
   * RLS refuses the catalog insert for anyone else.
   */
  async addByUrl({ name, url }: { name: string; url: string }): Promise<void> {
    const mine = { enabled: true, rating: 3, added_at: new Date().toISOString() };
    if (env.useMocks) {
      const id = `ns-added-${mockCatalog.length}`;
      mockCatalog.push({
        id,
        name,
        url,
        kind: null,
        covers: [],
        default_rating: 3,
        is_default: false,
        suggestion_reason: null,
        stories_this_month: null,
        created_at: mine.added_at,
      });
      mockMine.push({ ...mine, user_id: MOCK_USER_ID, source_id: id });
      return;
    }

    const { data, error } = await supabase
      .from('news_sources')
      .insert({ name, url })
      .select('id')
      .single();
    if (error) throw error;
    const { error: listError } = await supabase
      .from('user_sources')
      .insert({ ...mine, source_id: data.id });
    if (listError) throw listError;
  },
};
