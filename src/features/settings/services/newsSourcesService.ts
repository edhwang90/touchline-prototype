import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import sourceRows from '../mocks/newsSources.json';
import { newsSourceSchema } from '../schemas/newsSource.schema';
import type { NewsSource, NewsSourcePatch } from '../types/settings.types';

/** A `news_sources` row as Supabase returns it. */
export type NewsSourceRow = Database['public']['Tables']['news_sources']['Row'];

// Copied so changes made on mocks last for the session without touching the JSON module.
const mockRows: NewsSourceRow[] = (sourceRows as NewsSourceRow[]).map((row) => ({ ...row }));

/** Maps a `news_sources` row (snake_case) to a parsed app `NewsSource` (camelCase). */
export const toNewsSource = (row: NewsSourceRow): NewsSource => {
  return newsSourceSchema.parse({
    id: row.id,
    name: row.name,
    kind: row.kind,
    url: row.url,
    covers: row.covers,
    enabled: row.enabled,
    rating: row.rating,
    storiesThisMonth: row.stories_this_month,
    suggestionReason: row.suggestion_reason,
    addedAt: row.added_at,
  });
};

const findMockRow = (id: string): NewsSourceRow => {
  const row = mockRows.find((r) => r.id === id);
  if (!row) throw new Error(`No news source ${id}`);
  return row;
};

/** Reads and changes news sources in Supabase, or in mocks when `VITE_USE_MOCKS=true`. */
export const newsSourcesService = {
  /** Every news source: the user's list and the suggestions. */
  async getSources(): Promise<NewsSource[]> {
    if (env.useMocks) return mockRows.map(toNewsSource);

    const { data, error } = await supabase.from('news_sources').select('*').order('name');
    if (error) throw error;
    return data.map(toNewsSource);
  },

  /** Switches, rates, removes (`addedAt: null`) or adds (`addedAt` set) a source. */
  async update(id: string, patch: NewsSourcePatch): Promise<void> {
    const values = { enabled: patch.enabled, rating: patch.rating, added_at: patch.addedAt };
    if (env.useMocks) {
      Object.assign(findMockRow(id), values);
      return;
    }

    const { error } = await supabase.from('news_sources').update(values).eq('id', id);
    if (error) throw error;
  },

  /** Adds a feed the user pasted. It starts switched on with 3 stars. */
  async addByUrl({ name, url }: { name: string; url: string }): Promise<void> {
    const values = { name, url, enabled: true, rating: 3, added_at: new Date().toISOString() };
    if (env.useMocks) {
      mockRows.push({
        ...values,
        id: `ns-added-${mockRows.length}`,
        kind: null,
        covers: [],
        stories_this_month: null,
        suggestion_reason: null,
      });
      return;
    }

    const { error } = await supabase.from('news_sources').insert(values);
    if (error) throw error;
  },
};
