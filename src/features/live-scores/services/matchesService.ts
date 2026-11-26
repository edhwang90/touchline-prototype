import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import matchRows from '../mocks/matches.json';
import { matchSchema } from '../schemas/match.schema';
import type { Match } from '../types/liveScores.types';

type MatchRow = Database['public']['Tables']['matches']['Row'];

/** Days either side of today that Home loads matches for (Results and Next up). */
const WINDOW_DAYS = 14;

// Copied so pins made on mocks last for the session without touching the JSON module.
const mockRows = (matchRows as MatchRow[]).map((row) => ({ ...row }));

/** How long after load the mocks play their goal. */
export const MOCK_GOAL_DELAY_MS = 6000;

// The goal from the Home design: Liverpool go 2–1 up against Chelsea in the 61st minute.
const MOCK_GOAL = {
  id: 'm-liv-che',
  changes: {
    minute: 61,
    home_score: 2,
    goal_minutes: [23, 55, 61],
    last_event: '61′ Goal · Liverpool',
  },
} satisfies { id: string; changes: Partial<MatchRow> };

/** Maps a `matches` row (snake_case) to a parsed app `Match` (camelCase). */
export const toMatch = (row: MatchRow): Match => {
  return matchSchema.parse({
    id: row.id,
    competition: row.competition,
    round: row.round,
    venue: row.venue,
    kickoffAt: row.kickoff_at,
    status: row.status,
    minute: row.minute,
    home: { name: row.home_team, code: row.home_code, score: row.home_score },
    away: { name: row.away_team, code: row.away_code, score: row.away_score },
    goalMinutes: row.goal_minutes,
    lastEvent: row.last_event,
    pinned: row.pinned_at !== null,
  });
};

/** Reads matches and pins from Supabase, or from mocks when `VITE_USE_MOCKS=true`. */
export const matchesService = {
  /** Returns matches from two weeks back to two weeks ahead, by kick-off. */
  async getMatches(): Promise<Match[]> {
    if (env.useMocks) return mockRows.map(toMatch);

    const day = 24 * 60 * 60 * 1000;
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .gte('kickoff_at', new Date(Date.now() - WINDOW_DAYS * day).toISOString())
      .lte('kickoff_at', new Date(Date.now() + WINDOW_DAYS * day).toISOString())
      .order('kickoff_at');
    if (error) throw error;
    return data.map(toMatch);
  },

  /** Pins or unpins a match. */
  async setPinned(id: string, pinned: boolean): Promise<void> {
    const pinnedAt = pinned ? new Date().toISOString() : null;
    if (env.useMocks) {
      const row = mockRows.find((r) => r.id === id);
      if (!row) throw new Error(`No match ${id}`);
      row.pinned_at = pinnedAt;
      return;
    }

    const { error } = await supabase.from('matches').update({ pinned_at: pinnedAt }).eq('id', id);
    if (error) throw error;
  },

  /** Calls `onChange` with each inserted or updated match. Returns a function that unsubscribes. */
  subscribe(onChange: (match: Match) => void): () => void {
    if (env.useMocks) {
      // Mocks play one goal shortly after load, so the live update can be seen without Supabase.
      const timer = setTimeout(() => {
        const row = mockRows.find((r) => r.id === MOCK_GOAL.id);
        if (!row || row.home_score === MOCK_GOAL.changes.home_score) return;
        Object.assign(row, MOCK_GOAL.changes);
        onChange(toMatch(row));
      }, MOCK_GOAL_DELAY_MS);
      return () => clearTimeout(timer);
    }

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
