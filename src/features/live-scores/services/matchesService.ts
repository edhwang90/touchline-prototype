import { env } from '@/config/env';
import { MOCK_USER_ID } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import matchRows from '../mocks/matches.json';
import pinRows from '../mocks/userPins.json';
import { matchSchema } from '../schemas/match.schema';
import type { Match } from '../types/liveScores.types';

type MatchRow = Database['public']['Tables']['matches']['Row'];
type PinRow = Database['public']['Tables']['user_pins']['Row'];

/** Days either side of today that Home loads matches for (Results and Next up). */
const WINDOW_DAYS = 14;

// Copied so the mock goal and pins made on mocks last for the session without touching the JSON.
const mockRows = (matchRows as MatchRow[]).map((row) => ({ ...row }));
let mockPins: PinRow[] = (pinRows as PinRow[]).map((row) => ({ ...row }));

const isMockPinned = (matchId: string) =>
  mockPins.some((p) => p.user_id === MOCK_USER_ID && p.match_id === matchId);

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

/** Maps a `matches` row (snake_case), and whether the user pinned it, to a parsed app `Match`. */
export const toMatch = (row: MatchRow, pinned: boolean): Match => {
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
    pinned,
  });
};

/**
 * Reads matches with the signed-in user's pins, and changes their pins, in Supabase or in mocks
 * when `VITE_USE_MOCKS=true`. RLS limits user_pins to the signed-in user's rows.
 */
export const matchesService = {
  /** Returns matches from two weeks back to two weeks ahead, by kick-off. */
  async getMatches(): Promise<Match[]> {
    if (env.useMocks) return mockRows.map((row) => toMatch(row, isMockPinned(row.id)));

    const day = 24 * 60 * 60 * 1000;
    const { data, error } = await supabase
      .from('matches')
      .select('*, user_pins(pinned_at)')
      .gte('kickoff_at', new Date(Date.now() - WINDOW_DAYS * day).toISOString())
      .lte('kickoff_at', new Date(Date.now() + WINDOW_DAYS * day).toISOString())
      .order('kickoff_at');
    if (error) throw error;
    return data.map((row) => toMatch(row, row.user_pins.length > 0));
  },

  /** Pins or unpins a match. Pinning it again keeps the first pin. */
  async setPinned(id: string, pinned: boolean): Promise<void> {
    if (env.useMocks) {
      if (!pinned) {
        mockPins = mockPins.filter((p) => !(p.user_id === MOCK_USER_ID && p.match_id === id));
      } else if (!isMockPinned(id)) {
        mockPins.push({ user_id: MOCK_USER_ID, match_id: id, pinned_at: new Date().toISOString() });
      }
      return;
    }

    const { error } = pinned
      ? await supabase
          .from('user_pins')
          .upsert({ match_id: id }, { onConflict: 'user_id,match_id', ignoreDuplicates: true })
      : await supabase.from('user_pins').delete().eq('match_id', id);
    if (error) throw error;
  },

  /**
   * Calls `onChange` with each inserted or updated match. Returns a function that unsubscribes.
   * Realtime rows carry no pins, so `pinned` is false: useLiveMatches keeps the cached pin.
   */
  subscribe(onChange: (match: Match) => void): () => void {
    if (env.useMocks) {
      // Mocks play one goal shortly after load, so the live update can be seen without Supabase.
      const timer = setTimeout(() => {
        const row = mockRows.find((r) => r.id === MOCK_GOAL.id);
        if (!row || row.home_score === MOCK_GOAL.changes.home_score) return;
        Object.assign(row, MOCK_GOAL.changes);
        onChange(toMatch(row, false));
      }, MOCK_GOAL_DELAY_MS);
      return () => clearTimeout(timer);
    }

    const channel = supabase
      .channel('matches')
      .on<MatchRow>(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        (payload) => {
          if (payload.eventType !== 'DELETE') onChange(toMatch(payload.new, false));
        },
      )
      .subscribe();
    return () => void supabase.removeChannel(channel);
  },
};
