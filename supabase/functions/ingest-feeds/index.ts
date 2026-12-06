// Reads every news_sources feed, tags each item with a club and competition from follow_targets,
// classifies it, and writes stories. Then it reads one club's squad from API-Football, reads the
// opening and closing paragraphs of new stories' articles to settle their types, and groups rumor
// and transfer stories that name a known player into rumor threads. pg_cron calls it every 15
// minutes (see the ingest_feeds migration).
// Only the cron job can run it: withSupabase refuses any call without the project's "cron" secret
// key in its apikey header (Supabase's documented setup for scheduled functions).
import { type SupabaseContext, withSupabase } from 'npm:@supabase/server@1';
import { readLeads } from './article.ts';
import { BAIT, classifyWithLead, type StoryType } from './classify.ts';
import { type FeedItem, parseFeed } from './feed.ts';
import { parseSources, toStoryRows } from './pipeline.ts';
import { createPlayerIndex } from './players.ts';
import {
  buildReports,
  GAME_WINDOW_MS,
  type NewsStory,
  parseRows,
  type RumorStory,
  threadKey,
  threadUpdates,
  toReportRows,
  toThreadRows,
} from './rumors.ts';
import { fetchSquad, SQUAD_MAX_AGE_MS } from './squads.ts';
import { type CatalogTarget, createTagger, parseTargets } from './tagger.ts';

type Admin = SupabaseContext['supabaseAdmin'];

// Generic on purpose: never the project's name or URL.
const USER_AGENT = 'Mozilla/5.0 (compatible; FeedReader/1.0)';

/** Stories are kept this long, so only stories this recent are checked against their articles. */
const RUMOR_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
/** The most articles a run reads, 6 at a time: a few seconds. */
const ARTICLES_PER_RUN = 30;
/** The most rows PostgREST returns for one request. */
const PAGE = 1000;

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

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Pages through a read with range(); `page` must order its rows, or pages can overlap.
const readAll = async (
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
): Promise<unknown[]> => {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
};

/** One squad read: the club, how many players it listed, and why it failed. */
interface SquadSync {
  club: string | null;
  players: number;
  error: string | null;
}

// Reads the stalest club's squad, if it's more than 48 hours old: one API-Football request at
// most, which keeps a run every 15 minutes under the free plan's 100 a day. Null when no squad
// is due.
const syncSquad = async (admin: Admin, apiKey: string, now: Date): Promise<SquadSync | null> => {
  const stalest = await admin
    .from('club_squads')
    .select('club, api_football_id, synced_at')
    .order('synced_at', { ascending: true, nullsFirst: true })
    .limit(1);
  if (stalest.error) return { club: null, players: 0, error: stalest.error.message };
  const [squad] = parseRows('club_squads', stalest.data, {
    club: 'string',
    api_football_id: 'number',
    synced_at: 'string | null',
  });
  if (!squad) return null;
  if (squad.synced_at && now.getTime() - Date.parse(squad.synced_at) < SQUAD_MAX_AGE_MS) {
    return null;
  }

  const { club } = squad;
  const result = await fetchSquad(squad.api_football_id, apiKey);
  if (result.error !== null) return { club, players: 0, error: result.error };
  const synced = now.toISOString();
  // An empty list keeps the players already stored: more likely a gap at API-Football than a club
  // with nobody.
  if (result.players.length > 0) {
    const upsert = await admin.from('players').upsert(
      result.players.map((player) => ({ ...player, club, updated_at: synced })),
      { onConflict: 'id' },
    );
    if (upsert.error) return { club, players: 0, error: upsert.error.message };
    const ids = result.players.map((player) => player.id).join(',');
    const left = await admin.from('players').delete().eq('club', club).not('id', 'in', `(${ids})`);
    if (left.error) return { club, players: 0, error: left.error.message };
  }
  const marked = await admin.from('club_squads').update({ synced_at: synced }).eq('club', club);
  if (marked.error) return { club, players: 0, error: marked.error.message };
  return { club, players: result.players.length, error: null };
};

/** What a run did to rumor threads. */
interface RumorSync {
  /** Reports written. */
  reports: number;
  /** Threads created, or given a new title or summary. */
  threads: number;
  /** Stories checked this run that turned out to be news, not a move, and why. */
  news: NewsStory[];
  /** Stories checked this run that name known players, none of them enough to be who it's about. */
  unmatched: number;
  /** Stories checked this run whose player's name fits several players. */
  ambiguous: number;
}

/** A run that matched no story, because some clubs' squads haven't loaded yet. */
interface SquadsPending {
  squadsToLoad: number;
}

/** What a run's article reads did. */
interface ArticleCheck {
  /** Stories checked against their articles. */
  checked: number;
  /** Articles that couldn't be read: their stories kept their type, and their headlines alone named the player. */
  unread: number;
  /** Stories each type gained from their articles, or as news for a `NewsReason`. */
  retyped: Record<StoryType, number>;
}

/** What a run learned from stories' articles. */
interface StoryCheck {
  articles: ArticleCheck;
  rumors: RumorSync | SquadsPending;
}

// Builds reports for rumor and transfer stories checked against their articles this run. Threads
// take their titles and summaries from every report of the last 14 days.
const syncRumors = async (
  admin: Admin,
  targets: CatalogTarget[],
  now: Date,
  stories: RumorStory[],
): Promise<RumorSync> => {
  if (stories.length === 0) {
    return { reports: 0, threads: 0, news: [], unmatched: 0, ambiguous: 0 };
  }
  const since = new Date(now.getTime() - RUMOR_WINDOW_MS).toISOString();
  const [playerRows, reportRows, matchRows] = await Promise.all([
    readAll((from, to) =>
      admin.from('players').select('id, name, club').order('id').range(from, to),
    ),
    // A report keeps its story's published_at, so these are the reports of the last 14 days.
    readAll((from, to) =>
      admin
        .from('rumor_reports')
        .select('thread_id, url, claim, published_at')
        .gte('published_at', since)
        .order('id')
        .range(from, to),
    ),
    // The games a story of the last 14 days can be about.
    readAll((from, to) =>
      admin
        .from('matches')
        .select('home_team, away_team, kickoff_at')
        .gte('kickoff_at', new Date(Date.parse(since) - GAME_WINDOW_MS).toISOString())
        .lte('kickoff_at', new Date(now.getTime() + GAME_WINDOW_MS).toISOString())
        .order('id')
        .range(from, to),
    ),
  ]);
  const kickoffs = new Map<string, number[]>();
  const matches = parseRows('matches', matchRows, {
    home_team: 'string',
    away_team: 'string',
    kickoff_at: 'string',
  });
  for (const { home_team, away_team, kickoff_at } of matches) {
    for (const team of [home_team, away_team]) {
      kickoffs.set(team, [...(kickoffs.get(team) ?? []), Date.parse(kickoff_at)]);
    }
  }
  const players = createPlayerIndex(
    parseRows('players', playerRows, { id: 'number', name: 'string', club: 'string' }),
    targets,
  );
  const reported = parseRows('rumor_reports', reportRows, {
    thread_id: 'string',
    url: 'string',
    claim: 'string',
    published_at: 'string',
  });
  const { drafts, news, unmatched, ambiguous } = buildReports(stories, players, kickoffs);

  let created = 0;
  if (drafts.length > 0) {
    const { data, error } = await admin
      .from('rumor_threads')
      .upsert(toThreadRows(drafts, players), {
        onConflict: 'player_id,club,transfer_window',
        ignoreDuplicates: true,
      })
      .select('id');
    if (error) throw new Error(error.message);
    created = data.length;
  }

  const threads = parseRows(
    'rumor_threads',
    await readAll((from, to) =>
      admin
        .from('rumor_threads')
        .select('id, player_id, club, transfer_window, title, summary')
        .order('id')
        .range(from, to),
    ),
    {
      id: 'string',
      player_id: 'number',
      club: 'string',
      transfer_window: 'string',
      title: 'string',
      summary: 'string',
    },
  );
  const newReports = toReportRows(
    drafts,
    new Map(threads.map((thread) => [threadKey(thread), thread.id])),
  );
  let inserted = 0;
  if (newReports.length > 0) {
    const { data, error } = await admin
      .from('rumor_reports')
      .upsert(newReports, { onConflict: 'url', ignoreDuplicates: true })
      .select('url');
    if (error) throw new Error(error.message);
    inserted = data.length;
  }

  const updates = threadUpdates(threads, [...reported, ...newReports], players);
  const updateErrors = await Promise.all(
    updates.map(async ({ id, title, summary }) => {
      const { error } = await admin.from('rumor_threads').update({ title, summary }).eq('id', id);
      return error;
    }),
  );
  const updateError = updateErrors.find((error) => error !== null);
  if (updateError) throw new Error(updateError.message);

  return {
    reports: inserted,
    threads: created + updates.length,
    news,
    unmatched,
    ambiguous,
  };
};

// Reads the opening and closing paragraphs of the newest stories' articles that no run has read,
// settles each story's type from its article, and builds the rumor and transfer stories' reports
// from the same paragraphs. Nothing from an article is stored, so each story is checked once
// (`checked_at`). Rumors and transfers wait until every club's squad has loaded once: matching
// while squads load would give a story to whichever named player's club loaded first. Then a
// rumor or transfer can turn out to be news (see NewsReason).
const checkStories = async (
  admin: Admin,
  targets: CatalogTarget[],
  now: Date,
): Promise<StoryCheck> => {
  const pending = await admin
    .from('club_squads')
    .select('club', { count: 'exact', head: true })
    .is('synced_at', null);
  if (pending.error) throw new Error(pending.error.message);

  const since = new Date(now.getTime() - RUMOR_WINDOW_MS).toISOString();
  let unchecked = admin
    .from('stories')
    .select('id, url, type, headline, club, published_at, source_id')
    .is('checked_at', null)
    .gte('published_at', since)
    .not('url', 'is', null);
  if (pending.count) unchecked = unchecked.eq('type', 'news');
  const batch = await unchecked.order('published_at', { ascending: false }).limit(ARTICLES_PER_RUN);
  if (batch.error) throw new Error(batch.error.message);
  const stories = parseRows('stories', batch.data, {
    id: 'string',
    url: 'string',
    type: 'story_type',
    headline: 'string',
    club: 'string',
    published_at: 'string',
    source_id: 'string',
  });

  // A bait headline is news whatever its article says, so its article isn't read.
  const leads = await readLeads(
    stories.filter((story) => !BAIT.test(story.headline)).map((story) => story.url),
  );
  const read = stories.map((story) => {
    const lead = leads.get(story.url) ?? [];
    const item = { title: story.headline, summary: '', url: story.url, publishedAt: null };
    return { ...story, lead, settled: classifyWithLead(item, lead, story.type) };
  });

  const rumorStories = read.filter((story) => story.settled !== 'news');
  const rumors = pending.count
    ? { squadsToLoad: pending.count }
    : await syncRumors(admin, targets, now, rumorStories);

  // A rumor or transfer that's news after all (see NewsReason).
  const news = new Set('news' in rumors ? rumors.news.map((story) => story.url) : []);
  const checked = read.map((story) => ({
    ...story,
    settled: news.has(story.url) ? ('news' as const) : story.settled,
  }));
  const retyped: Record<StoryType, number> = { news: 0, transfer: 0, rumor: 0 };
  const moved = checked.filter((story) => story.settled !== story.type);
  for (const [type, group] of Map.groupBy(moved, (story) => story.settled)) {
    const ids = group.map((story) => story.id);
    const { error } = await admin.from('stories').update({ type }).in('id', ids);
    if (error) throw new Error(error.message);
    retyped[type] = ids.length;
  }

  // A story its article makes a rumor or transfer while squads load is read again once they have.
  const doneIds = checked
    .filter((story) => !pending.count || story.settled === 'news')
    .map((story) => story.id);
  if (doneIds.length > 0) {
    const { error } = await admin
      .from('stories')
      .update({ checked_at: now.toISOString() })
      .in('id', doneIds);
    if (error) throw new Error(error.message);
  }
  const unread = stories.filter((story) => leads.get(story.url) === null).length;
  return { articles: { checked: stories.length, unread, retyped }, rumors };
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
    const targets = parseTargets(targetsRes.data);
    const tag = createTagger(targets);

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

    // A failed squad read never fails the run: the club stays stalest, so the next run retries it.
    const apiKey = Deno.env.get('API_FOOTBALL_KEY');
    const squad = apiKey
      ? await syncSquad(admin, apiKey, now).catch((e): SquadSync => ({
          club: null,
          players: 0,
          error: message(e),
        }))
      : null;

    let check: StoryCheck;
    try {
      check = await checkStories(admin, targets, now);
    } catch (e) {
      return json({ error: message(e) }, 500);
    }

    return json({
      inserted: insertedUrls.size,
      byType,
      squad,
      ...check,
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
