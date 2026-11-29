// Reads every news_sources feed, tags each item with a club and competition from follow_targets,
// classifies it, and writes stories. pg_cron calls it once a day, at 00:00 UTC (see the ingest_feeds
// migration). Stories only: rumor threads come later.
// Only the cron job can run it: withSupabase refuses any call without the project's "cron" secret
// key in its apikey header (Supabase's documented setup for scheduled functions).
import { withSupabase } from 'npm:@supabase/server@1';
import type { StoryType } from './classify.ts';
import { type FeedItem, parseFeed } from './feed.ts';
import { parseSources, toStoryRows } from './pipeline.ts';
import { createTagger, parseTargets } from './tagger.ts';

// Generic on purpose: never the project's name or URL.
const USER_AGENT = 'Mozilla/5.0 (compatible; FeedReader/1.0)';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const fetchFeed = async (url: string): Promise<FeedItem[]> => {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseFeed(await res.text()).items;
};

// No CORS: browsers never call this.
export default {
  fetch: withSupabase({ auth: 'secret:cron' }, async (req, ctx) => {
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

    // Bypasses RLS: only Edge Functions write stories.
    const admin = ctx.supabaseAdmin;
    const now = new Date();

    const [sourcesRes, targetsRes] = await Promise.all([
      admin.from('news_sources').select('id, name, url'),
      admin.from('follow_targets').select('name, kind, detail'),
    ]);
    if (sourcesRes.error) return json({ error: sourcesRes.error.message }, 500);
    if (targetsRes.error) return json({ error: targetsRes.error.message }, 500);
    const tag = createTagger(parseTargets(targetsRes.data));

    // One feed failing (network, non-2xx, not a feed) is recorded and doesn't stop the others.
    const feeds = await Promise.all(
      parseSources(sourcesRes.data).map(async (source) => {
        try {
          const items = await fetchFeed(source.url);
          return {
            source,
            items: items.length,
            ...toStoryRows(items, source, tag, now),
            error: null,
          };
        } catch (e) {
          const error = e instanceof Error ? e.message : String(e);
          return { source, items: 0, rows: [], skipped: null, error };
        }
      }),
    );

    // Stories already written (same url) are left alone, so reruns are idempotent. Only the rows
    // actually inserted come back.
    const rows = feeds.flatMap((feed) => feed.rows);
    const insertedUrls = new Set<string>();
    if (rows.length > 0) {
      const { data: inserted, error } = await admin
        .from('stories')
        .upsert(rows, { onConflict: 'url', ignoreDuplicates: true })
        .select('url');
      if (error) return json({ error: error.message }, 500);
      for (const row of inserted ?? []) insertedUrls.add(row.url);
    }

    // Recount each source read without error from what's stored, so a partial run converges.
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    const countErrors = await Promise.all(
      feeds
        .filter((feed) => !feed.error)
        .map(async ({ source }) => {
          const { count, error } = await admin
            .from('stories')
            .select('id', { count: 'exact', head: true })
            .eq('source_id', source.id)
            .gte('published_at', monthStart);
          if (error) return error;
          const { error: updateError } = await admin
            .from('news_sources')
            .update({ stories_this_month: count ?? 0 })
            .eq('id', source.id);
          return updateError;
        }),
    );
    const countError = countErrors.find((error) => error !== null);
    if (countError) return json({ error: countError.message }, 500);

    const byType: Record<StoryType, number> = { news: 0, transfer: 0, rumor: 0 };
    for (const row of rows) if (insertedUrls.has(row.url)) byType[row.type]++;

    return json({
      inserted: insertedUrls.size,
      byType,
      sources: feeds.map(({ source, items, rows, skipped, error }) => ({
        source: source.name,
        items,
        tagged: rows.length,
        skipped,
        inserted: rows.filter((row) => insertedUrls.has(row.url)).length,
        error,
      })),
    });
  }),
};
