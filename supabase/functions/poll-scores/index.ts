// Syncs fixtures and final results for the catalog's competitions from football-data.org, and
// writes matches. pg_cron calls it every 3 hours (see the sync_fixtures migration). No live
// scoring: Fixtures shows a match past kick-off as underway, and its score once it's finished.
// Only the cron job can run it: withSupabase refuses any call without the project's "cron" secret
// key in its apikey header (Supabase's documented setup for scheduled functions).
import { withSupabase } from 'npm:@supabase/server@1';
import { changedRows, COMPETITIONS, createTeamMatcher, parseMatches, toMatchRows } from './sync.ts';

const API = 'https://api.football-data.org/v4';
/** Days either side of today to sync: the window Home reads. */
const WINDOW_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

// football-data.org says why it refused a request in the body: a bad token, the rate limit, a
// competition the plan doesn't cover.
const refusal = async (res: Response): Promise<string> => {
  try {
    const body: unknown = await res.json();
    if (typeof body === 'object' && body !== null && 'message' in body) {
      return `football-data.org: ${String(body.message)}`;
    }
  } catch {
    // Not JSON: the status says enough.
  }
  return `football-data.org answered HTTP ${res.status}.`;
};

// No CORS: browsers never call this.
export default {
  fetch: withSupabase({ auth: 'secret:cron' }, async (req, ctx) => {
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    const token = Deno.env.get('FOOTBALL_DATA_TOKEN');
    if (!token) return json({ error: 'The FOOTBALL_DATA_TOKEN secret is not set.' }, 500);

    // Bypasses RLS: only Edge Functions write matches.
    const admin = ctx.supabaseAdmin;
    const now = new Date();
    const clubs = await admin.from('follow_targets').select('name').eq('kind', 'club');
    if (clubs.error) return json({ error: clubs.error.message }, 500);
    const matchTeam = createTeamMatcher(clubs.data.map((club: { name: string }) => club.name));

    const day = (offset: number) =>
      new Date(now.getTime() + offset * DAY_MS).toISOString().slice(0, 10);
    const range = `dateFrom=${day(-WINDOW_DAYS)}&dateTo=${day(WINDOW_DAYS)}`;

    // One competition failing (network, football-data.org refusing) is recorded and doesn't stop
    // the others. One request each: 6 a run, under the free tier's 10 a minute.
    const competitions = await Promise.all(
      Object.entries(COMPETITIONS).map(async ([code, competition]) => {
        try {
          const res = await fetch(`${API}/competitions/${code}/matches?${range}`, {
            headers: { 'X-Auth-Token': token },
            signal: AbortSignal.timeout(15_000),
          });
          if (!res.ok) throw new Error(await refusal(res));
          return {
            competition,
            ...toMatchRows(parseMatches(await res.json()), competition, matchTeam),
            error: null,
          };
        } catch (e) {
          return {
            competition,
            rows: [],
            off: [],
            unmatched: [],
            unknownStatus: [],
            error: message(e),
          };
        }
      }),
    );

    const rows = competitions.flatMap((c) => c.rows);
    const stored = rows.length
      ? await admin
          .from('matches')
          .select(
            'football_data_id, competition, round, venue, kickoff_at, status, home_team, away_team, home_score, away_score',
          )
          .in(
            'football_data_id',
            rows.map((row) => row.football_data_id),
          )
      : { data: [], error: null };
    if (stored.error) return json({ error: stored.error.message }, 500);
    const changed = changedRows(rows, stored.data ?? []);

    // Reruns converge: a match is one row, keyed by its football-data.org id.
    if (changed.length > 0) {
      const updatedAt = now.toISOString();
      const { error } = await admin.from('matches').upsert(
        changed.map((row) => ({ ...row, updated_at: updatedAt })),
        { onConflict: 'football_data_id' },
      );
      if (error) return json({ error: error.message }, 500);
    }

    const off = competitions.flatMap((c) => c.off);
    if (off.length > 0) {
      const { error } = await admin.from('matches').delete().in('football_data_id', off);
      if (error) return json({ error: error.message }, 500);
    }

    return json({
      matches: rows.length,
      written: changed.length,
      takenOff: off.length,
      competitions: competitions.map(({ competition, rows, off, unknownStatus, error }) => ({
        competition,
        matches: rows.length,
        takenOff: off.length,
        unknownStatus,
        error,
      })),
      // Teams outside the catalog. A catalog club here needs an entry in API_NAMES.
      unmatched: [...new Set(competitions.flatMap((c) => c.unmatched))].sort(),
    });
  }),
};
