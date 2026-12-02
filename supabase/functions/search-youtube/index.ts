// Searches YouTube for soccer channels, for "Find people and shows" in Settings. The YouTube Data
// API needs a key, so the browser asks here and the key stays a Supabase secret
// (YOUTUBE_API_KEY). Returns each channel's name, handle, reach and feed URL, nothing else.
//
// Anyone using the app may call it, guests included, and guests hold only the publishable key, so
// withSupabase checks that key and ignores any user JWT (see config.toml for verify_jwt). Each
// search spends 101 of the project's 10,000 daily quota units, so about 99 searches a day.
import { withSupabase } from 'npm:@supabase/server@1';
import { type Channel, SearchError, searchChannels } from './youtube.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

// shortcut: answers live only in this warm isolate, at most 100 of them for 6 hours, so another
// isolate or a cold start searches again. Move them to a table if the daily quota runs short.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX = 100;
const cache = new Map<string, { channels: Channel[]; expires: number }>();

const remember = (query: string, channels: Channel[]) => {
  cache.delete(query);
  const oldest = cache.keys().next().value;
  if (cache.size >= CACHE_MAX && oldest !== undefined) cache.delete(oldest);
  cache.set(query, { channels, expires: Date.now() + CACHE_TTL_MS });
};

export default {
  fetch: withSupabase({ auth: 'publishable:*' }, async (req) => {
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    const body: unknown = await req.json().catch(() => null);
    const query =
      typeof body === 'object' && body !== null && 'query' in body && typeof body.query === 'string'
        ? body.query.trim()
        : '';
    if (query.length < 1 || query.length > 100) {
      return json({ error: 'Send a search of 1 to 100 characters as { "query": "…" }.' }, 400);
    }
    const key = Deno.env.get('YOUTUBE_API_KEY');
    if (!key) return json({ error: "YouTube search isn't set up yet." }, 503);

    const cached = cache.get(query.toLowerCase());
    if (cached && cached.expires > Date.now()) return json({ channels: cached.channels });
    try {
      const channels = await searchChannels(query, key);
      remember(query.toLowerCase(), channels);
      return json({ channels });
    } catch (error) {
      if (error instanceof SearchError) return json({ error: error.message }, error.status);
      // Only the error's name: a fetch error quotes the URL, and the URL holds the key.
      console.error('search-youtube', error instanceof Error ? error.name : typeof error);
      return json({ error: "Couldn't reach YouTube. Try again." }, 502);
    }
  }),
};
