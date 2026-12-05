import { env } from '@/config/env';
import { isGuest } from '@/features/auth';
import { type NewsSource, newsSourcesService } from '@/features/settings';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import threadRows from '../mocks/rumorThreads.json';
import { rumorThreadSchema } from '../schemas/rumorThread.schema';
import type { RumorThread } from '../types/rumors.types';

type Tables = Database['public']['Tables'];
type ThreadTableRow = Tables['rumor_threads']['Row'];

/** A `my_rumor_reports` row: a report rated the way the signed-in user rates its source. */
type ReportRow = Database['public']['Views']['my_rumor_reports']['Row'];

/** A thread with its rated reports, as `select('*, my_rumor_reports(*)')` returns it. */
export type ThreadRow = ThreadTableRow & { my_rumor_reports: ReportRow[] };

/**
 * A thread with its `rumor_reports` table rows, as the mock JSON holds it and
 * `select('*, rumor_reports(*)')` returns it.
 */
export type ThreadWithReportsRow = ThreadTableRow & {
  rumor_reports: Tables['rumor_reports']['Row'][];
};

const DAY_MS = 86_400_000;

// The mock reports are dated around Sat 28 Nov 2026, the design's "today".
const MOCK_TODAY = Date.UTC(2026, 10, 28);

/** Maps a thread row and its reports (snake_case) to a parsed app `RumorThread`, newest report first. */
export const toRumorThread = (row: ThreadRow): RumorThread => {
  // Parse before sorting: view columns are typed nullable, and the schema rejects nulls.
  const thread = rumorThreadSchema.parse({
    id: row.id,
    club: row.club,
    direction: row.direction,
    window: row.transfer_window,
    title: row.title,
    summary: row.summary,
    reports: row.my_rumor_reports.map((report) => ({
      id: report.id,
      publishedAt: report.published_at,
      source: { name: report.source_name, rating: report.source_rating },
      stance: report.stance,
      movedTo: report.stage,
      claim: report.claim,
      url: report.url,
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
 * What the `my_rumor_reports` view does, for mocks and guests: names each report's source and
 * rates it the user's way, or at the catalog's default when they don't list it (see
 * `toNewsSource`).
 */
export const withUserRatings = (row: ThreadWithReportsRow, sources: NewsSource[]): ThreadRow => {
  const { rumor_reports: reports, ...thread } = row;
  return {
    ...thread,
    my_rumor_reports: reports.map((report) => {
      const source = sources.find((s) => s.id === report.source_id);
      if (!source) throw new Error(`No news source ${report.source_id}`);
      return { ...report, source_name: source.name, source_rating: source.rating };
    }),
  };
};

/**
 * The mock threads, moved onto this device's calendar: each report keeps its designed clock time
 * and its day relative to the design's "today", in the local time zone. Keeps "14:05 today",
 * "This wk" and "1 new" reading as designed wherever and whenever the mocks run.
 */
const getMockThreads = async (now: Date): Promise<RumorThread[]> => {
  const sources = await newsSourcesService.getSources();
  // The mock times are the design's wall clock, written as UTC. A whole-day shift of the instants
  // would move them across midnight in zones far from UTC (16:58Z is 01:58 tomorrow in Seoul).
  const shift = (iso: string) => {
    const at = new Date(iso);
    const days = Math.floor((at.getTime() - MOCK_TODAY) / DAY_MS);
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + days,
      at.getUTCHours(),
      at.getUTCMinutes(),
      at.getUTCSeconds(),
    ).toISOString();
  };
  return (threadRows as ThreadWithReportsRow[]).map((row) =>
    toRumorThread(
      withUserRatings(
        {
          ...row,
          rumor_reports: row.rumor_reports.map((r) => ({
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
 * Reads rumor threads from Supabase, rated by the admin's list there or a guest's in this
 * browser, or from mocks when `VITE_USE_MOCKS=true`.
 */
export const rumorsService = {
  /** Every rumor thread with its reports, newest report first, rated the user's way. */
  async getThreads(): Promise<RumorThread[]> {
    if (env.useMocks) return getMockThreads(new Date());
    if (isGuest()) {
      const [threads, sources] = await Promise.all([
        supabase.from('rumor_threads').select('*, rumor_reports(*)'),
        newsSourcesService.getSources(),
      ]);
      if (threads.error) throw threads.error;
      return threads.data.map((row) => toRumorThread(withUserRatings(row, sources)));
    }

    const { data, error } = await supabase.from('rumor_threads').select('*, my_rumor_reports(*)');
    if (error) throw error;
    return data.map(toRumorThread);
  },
};
