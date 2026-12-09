// Syncs the catalog's competitions from football-data.org, and writes matches. pg_cron calls it
// every 3 hours for fixtures and results 14 days either side of today (see the sync_fixtures
// migration), and every minute with {"live": true} for live scores (see the live_scores migration).
// Only the cron jobs can run it: withSupabase refuses any call without the project's "cron" secret
// key in its apikey header (Supabase's documented setup for scheduled functions).
import { withSupabase } from 'npm:@supabase/server@1';
import {
  changedRows,
  COMPETITIONS,
  type CompetitionRows,
  createTeamMatcher,
  parseMatches,
  toMatchRows,
  withGoals,
  withoutRegressions,
} from './sync.ts';

const API = 'https://api.football-data.org/v4';
/** Days either side of today to sync: the window Home reads. */
const WINDOW_DAYS = 14;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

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
    const body: unknown = await req.json().catch(() => null);
    const live = typeof body === 'object' && body !== null && 'live' in body && body.live === true;

    // The every-minute job asks football-data.org only while a match may be on: one that kicked
    // off in the last 3 hours, or is about to, and isn't finished.
    if (live) {
      const on = await admin
        .from('matches')
        .select('id', { count: 'exact', head: true })
        .neq('status', 'finished')
        .gte('kickoff_at', new Date(now.getTime() - 3 * HOUR_MS).toISOString())
        .lte('kickoff_at', new Date(now.getTime() + 5 * MINUTE_MS).toISOString());
      if (on.error) return json({ error: on.error.message }, 500);
      if (!on.count) return json({ live, skipped: 'No match is on.' });
    }

    const clubs = await admin.from('follow_targets').select('name').eq('kind', 'club');
    if (clubs.error) return json({ error: clubs.error.message }, 500);
    const matchTeam = createTeamMatcher(clubs.data.map((club: { name: string }) => club.name));

    const day = (offset: number) =>
      new Date(now.getTime() + offset * DAY_MS).toISOString().slice(0, 10);
    const get = async (path: string) => {
      const res = await fetch(`${API}${path}`, {
        headers: { 'X-Auth-Token': token },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(await refusal(res));
      return parseMatches(await res.json());
    };
    type Synced = CompetitionRows & { competition: string; error: string | null };
    const failed = (competition: string, e: unknown): Synced => ({
      competition,
      rows: [],
      off: [],
      unmatched: [],
      unknownStatus: [],
      error: message(e),
    });

    let competitions: Synced[];
    if (live) {
      // One request for yesterday's and today's matches in every competition, so a run adds at
      // most 1 to the 6 the 3-hourly sync makes, under the free tier's 10 a minute. dateTo is
      // excluded (football-data.org's v4 changelog), so it's tomorrow.
      try {
        const codes = Object.keys(COMPETITIONS).join(',');
        const matches = await get(
          `/matches?competitions=${codes}&dateFrom=${day(-1)}&dateTo=${day(1)}`,
        );
        competitions = Object.entries(COMPETITIONS).map(([code, competition]) => ({
          competition,
          ...toMatchRows(
            matches.filter((m) => m.competitionCode === code),
            competition,
            matchTeam,
            now,
          ),
          error: null,
        }));
      } catch (e) {
        competitions = Object.values(COMPETITIONS).map((competition) => failed(competition, e));
      }
    } else {
      // One competition failing (network, football-data.org refusing) is recorded and doesn't
      // stop the others. One request each: 6 a run.
      competitions = await Promise.all(
        Object.entries(COMPETITIONS).map(async ([code, competition]) => {
          try {
            const range = `dateFrom=${day(-WINDOW_DAYS)}&dateTo=${day(WINDOW_DAYS)}`;
            const matches = await get(`/competitions/${code}/matches?${range}`);
            return {
              competition,
              ...toMatchRows(matches, competition, matchTeam, now),
              error: null,
            };
          } catch (e) {
            return failed(competition, e);
          }
        }),
      );
    }

    const found = competitions.flatMap((c) => c.rows);
    const stored = found.length
      ? await admin
          .from('matches')
          .select(
            'football_data_id, competition, round, venue, kickoff_at, status, minute, home_team, away_team, home_code, away_code, home_score, away_score, goal_minutes, last_event',
          )
          .in(
            'football_data_id',
            found.map((row) => row.football_data_id),
          )
      : { data: [], error: null };
    if (stored.error) return json({ error: stored.error.message }, 500);
    const rows = withGoals(withoutRegressions(found, stored.data ?? []), stored.data ?? []);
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
      live,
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
