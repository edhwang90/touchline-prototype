import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import matchRows from '../mocks/matches.json';
import { matchSchema } from '../schemas/match.schema';
import type { Match } from '../types/liveScores.types';

type MatchRow = Database['public']['Tables']['matches']['Row'];

/** Days either side of today that Home loads matches for (Upcoming and Results). */
const WINDOW_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

// The mocks are dated around Saturday 28 November 2026. They move by whole days so that day is today,
// and Fixtures reads as it would with real data.
const MOCK_TODAY_MS = Date.UTC(2026, 10, 28);
const mockShiftMs = Math.floor((Date.now() - MOCK_TODAY_MS) / DAY_MS) * DAY_MS;
const mockRows = (matchRows as MatchRow[]).map((row) => ({
  ...row,
  kickoff_at: new Date(Date.parse(row.kickoff_at) + mockShiftMs).toISOString(),
}));

/** Maps a `matches` row (snake_case) to a parsed app `Match`. */
export const toMatch = (row: MatchRow): Match =>
  matchSchema.parse({
    id: row.id,
    competition: row.competition,
    round: row.round,
    venue: row.venue,
    kickoffAt: row.kickoff_at,
    status: row.status,
    home: { name: row.home_team, score: row.home_score },
    away: { name: row.away_team, score: row.away_score },
  });

/** Reads matches, which anyone can read, signed in or not. poll-scores writes them. */
export const matchesService = {
  /** Returns matches from two weeks back to two weeks ahead, by kick-off. */
  async getMatches(): Promise<Match[]> {
    if (env.useMocks) return mockRows.map(toMatch);
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .gte('kickoff_at', new Date(Date.now() - WINDOW_DAYS * DAY_MS).toISOString())
      .lte('kickoff_at', new Date(Date.now() + WINDOW_DAYS * DAY_MS).toISOString())
      .order('kickoff_at');
    if (error) throw error;
    return data.map(toMatch);
  },

  /**
   * Calls `onChange` with each inserted or updated match. Returns a function that unsubscribes.
   * On mocks nothing changes.
   */
  subscribe(onChange: (match: Match) => void): () => void {
    if (env.useMocks) return () => {};
    const channel = supabase
      .channel('matches')
      .on<MatchRow>(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        (payload) => {
          if (payload.eventType !== 'DELETE') onChange(toMatch(payload.new));
        },
      )
      .subscribe();
    return () => void supabase.removeChannel(channel);
  },
};
