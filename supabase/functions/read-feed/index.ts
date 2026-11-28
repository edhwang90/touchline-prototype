// Reads one RSS or Atom feed for the app: a user's own feed, which browsers can't fetch themselves
// (most feeds send no CORS headers). Parses, tags and classifies it the way ingest-feeds does, and
// returns only the stories, never the raw body, so it's no use as a general proxy. Writes nothing.
//
// Anyone using the app may call it, guests included, and guests hold only the publishable key, so
// withSupabase checks that key and ignores any user JWT (see config.toml for verify_jwt).
import { withSupabase } from 'npm:@supabase/server@1';
import { type Feed, parseFeed } from '../ingest-feeds/feed.ts';
import { toStories } from '../ingest-feeds/pipeline.ts';
import { createTagger, parseTargets } from '../ingest-feeds/tagger.ts';
import { describeFailure, type Failure, FeedError, fetchFeedText, toFailure } from './guard.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const fail = (failure: Failure) => {
  const { status, message } = describeFailure(failure);
  return json({ error: message }, status);
};

// The club and league catalog changes by migration only, so a warm isolate reuses it for a while.
const CATALOG_TTL_MS = 10 * 60 * 1000;
let catalog: { tag: ReturnType<typeof createTagger>; expires: number } | null = null;

export default {
  fetch: withSupabase({ auth: 'publishable:*' }, async (req, ctx) => {
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    const body: unknown = await req.json().catch(() => null);
    const url =
      typeof body === 'object' && body !== null && 'url' in body && typeof body.url === 'string'
        ? body.url.trim()
        : null;
    if (url === null) return fail({ code: 'bad_request' });

    let feed: Feed;
    try {
      const text = await fetchFeedText(url);
      try {
        feed = parseFeed(text);
      } catch {
        throw new FeedError({ code: 'not_a_feed' });
      }
    } catch (error) {
      if (!(error instanceof FeedError)) console.error('read-feed', error);
      return fail(toFailure(error));
    }

    if (!catalog || catalog.expires < Date.now()) {
      // follow_targets is readable without signing in, so the anonymous client is enough.
      const { data, error } = await ctx.supabase
        .from('follow_targets')
        .select('name, kind, detail');
      if (error) return json({ error: "Couldn't read the club catalog. Try again." }, 500);
      catalog = { tag: createTagger(parseTargets(data)), expires: Date.now() + CATALOG_TTL_MS };
    }

    const { stories, skipped } = toStories(feed.items, catalog.tag, new Date());
    return json({ title: feed.title, stories, skipped });
  }),
};
