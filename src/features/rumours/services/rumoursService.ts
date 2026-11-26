import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import threadRows from '../mocks/rumourThreads.json';
import { rumourThreadSchema } from '../schemas/rumourThread.schema';
import type { RumourThread } from '../types/rumours.types';

type Tables = Database['public']['Tables'];
type ReportRow = Tables['rumour_reports']['Row'];

/** A `rumour_threads` row with its reports, as `select('*, rumour_reports(*)')` returns it. */
export type ThreadRow = Tables['rumour_threads']['Row'] & { rumour_reports: ReportRow[] };

const DAY_MS = 86_400_000;

// The mock reports are dated around Sat 28 Nov 2026, the design's "today".
const MOCK_TODAY = Date.UTC(2026, 10, 28);

/** Maps a thread row and its reports (snake_case) to a parsed app `RumourThread`, newest report first. */
export const toRumourThread = (row: ThreadRow): RumourThread => {
  return rumourThreadSchema.parse({
    id: row.id,
    club: row.club,
    direction: row.direction,
    window: row.transfer_window,
    title: row.title,
    summary: row.summary,
    reports: row.rumour_reports
      .toSorted((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
      .map((report) => ({
        id: report.id,
        publishedAt: report.published_at,
        source: { name: report.source_name, rating: report.source_rating },
        stance: report.stance,
        movedTo: report.stage,
        claim: report.claim,
      })),
  });
};

/**
 * The mock threads, moved by whole days so their "today" is the real today.
 * Keeps "14:05 today", "This wk" and "1 new" reading as designed whenever the mocks run.
 */
const getMockThreads = (now: Date): RumourThread[] => {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const shiftMs = Math.round((today - MOCK_TODAY) / DAY_MS) * DAY_MS;
  const shift = (iso: string) => new Date(Date.parse(iso) + shiftMs).toISOString();
  return (threadRows as ThreadRow[]).map((row) =>
    toRumourThread({
      ...row,
      rumour_reports: row.rumour_reports.map((r) => ({
        ...r,
        published_at: shift(r.published_at),
      })),
    }),
  );
};

/** Reads rumour threads from Supabase, or from mocks when `VITE_USE_MOCKS=true`. */
export const rumoursService = {
  /** Every rumour thread with its reports, newest report first. */
  async getThreads(): Promise<RumourThread[]> {
    if (env.useMocks) return getMockThreads(new Date());

    const { data, error } = await supabase.from('rumour_threads').select('*, rumour_reports(*)');
    if (error) throw error;
    return data.map(toRumourThread);
  },
};
