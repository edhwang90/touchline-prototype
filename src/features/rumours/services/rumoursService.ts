import { env } from '@/config/env';
import { isGuest } from '@/features/auth';
import { type NewsSource, newsSourcesService } from '@/features/settings';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import threadRows from '../mocks/rumourThreads.json';
import { rumourThreadSchema } from '../schemas/rumourThread.schema';
import type { RumourThread } from '../types/rumours.types';

type Tables = Database['public']['Tables'];
type ThreadTableRow = Tables['rumour_threads']['Row'];

/** A `my_rumour_reports` row: a report rated the way the signed-in user rates its source. */
type ReportRow = Database['public']['Views']['my_rumour_reports']['Row'];

/** A thread with its rated reports, as `select('*, my_rumour_reports(*)')` returns it. */
export type ThreadRow = ThreadTableRow & { my_rumour_reports: ReportRow[] };

/**
 * A thread with its `rumour_reports` table rows, as the mock JSON holds it and
 * `select('*, rumour_reports(*)')` returns it.
 */
export type ThreadWithReportsRow = ThreadTableRow & {
  rumour_reports: Tables['rumour_reports']['Row'][];
};

const DAY_MS = 86_400_000;

// The mock reports are dated around Sat 28 Nov 2026, the design's "today".
const MOCK_TODAY = Date.UTC(2026, 10, 28);

/** Maps a thread row and its reports (snake_case) to a parsed app `RumourThread`, newest report first. */
export const toRumourThread = (row: ThreadRow): RumourThread => {
  // Parse before sorting: view columns are typed nullable, and the schema rejects nulls.
  const thread = rumourThreadSchema.parse({
    id: row.id,
    club: row.club,
    direction: row.direction,
    window: row.transfer_window,
    title: row.title,
    summary: row.summary,
    reports: row.my_rumour_reports.map((report) => ({
      id: report.id,
      publishedAt: report.published_at,
      source: { name: report.source_name, rating: report.source_rating },
      stance: report.stance,
      movedTo: report.stage,
      claim: report.claim,
    })),
  });
  return {
    ...thread,
    reports: thread.reports.toSorted(
      (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
    ),
  };
};

/**
 * What the `my_rumour_reports` view does, for mocks and guests: names each report's source and
 * rates it the user's way, or at the catalog's default when they don't list it (see
 * `toNewsSource`).
 */
export const withUserRatings = (row: ThreadWithReportsRow, sources: NewsSource[]): ThreadRow => {
  const { rumour_reports: reports, ...thread } = row;
  return {
    ...thread,
    my_rumour_reports: reports.map((report) => {
      const source = sources.find((s) => s.id === report.source_id);
      if (!source) throw new Error(`No news source ${report.source_id}`);
      return { ...report, source_name: source.name, source_rating: source.rating };
    }),
  };
};

/**
 * The mock threads, moved by whole days so their "today" is the real today.
 * Keeps "14:05 today", "This wk" and "1 new" reading as designed whenever the mocks run.
 */
const getMockThreads = async (now: Date): Promise<RumourThread[]> => {
  const sources = await newsSourcesService.getSources();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const shiftMs = Math.round((today - MOCK_TODAY) / DAY_MS) * DAY_MS;
  const shift = (iso: string) => new Date(Date.parse(iso) + shiftMs).toISOString();
  return (threadRows as ThreadWithReportsRow[]).map((row) =>
    toRumourThread(
      withUserRatings(
        {
          ...row,
          rumour_reports: row.rumour_reports.map((r) => ({
            ...r,
            published_at: shift(r.published_at),
          })),
        },
        sources,
      ),
    ),
  );
};

/**
 * Reads rumour threads from Supabase, rated by the admin's list there or a guest's in this
 * browser, or from mocks when `VITE_USE_MOCKS=true`.
 */
export const rumoursService = {
  /** Every rumour thread with its reports, newest report first, rated the user's way. */
  async getThreads(): Promise<RumourThread[]> {
    if (env.useMocks) return getMockThreads(new Date());
    if (isGuest()) {
      const [threads, sources] = await Promise.all([
        supabase.from('rumour_threads').select('*, rumour_reports(*)'),
        newsSourcesService.getSources(),
      ]);
      if (threads.error) throw threads.error;
      return threads.data.map((row) => toRumourThread(withUserRatings(row, sources)));
    }

    const { data, error } = await supabase.from('rumour_threads').select('*, my_rumour_reports(*)');
    if (error) throw error;
    return data.map(toRumourThread);
  },
};
