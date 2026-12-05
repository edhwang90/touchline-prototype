import { useQuery } from '@tanstack/react-query';
import { type FollowTarget, toCrest, useFollowTargets } from '@/features/following';
import { useRumorsStore } from '@/store';
import { calendarDaysFrom } from '@/utils';
import { DEAL_STAGES } from '../schemas/rumorThread.schema';
import { rumorsService } from '../services/rumorsService';
import type {
  ClubChip,
  ReportStance,
  RumorThread,
  RumorTracker,
  ThreadSummary,
} from '../types/rumors.types';

/** Query keys for rumor threads. */
export const rumorsKeys = {
  all: ['rumors'] as const,
};

/** Threads listed before Show more. The design shows six (three for each of two clubs). */
export const THREADS_SHOWN = 6;

const AGAINST: ReadonlySet<ReportStance> = new Set(['denies', 'disputes']);
const CONFIRMED: ReadonlySet<ReportStance> = new Set(['confirms', 'fee_agreed']);

/**
 * Works out a thread's stage, confidence and report counts from its reports.
 * The stage is the furthest any report moved the deal, so a later report that only says the club
 * is still interested doesn't take a deal in talks back to interest.
 * Confidence is the average source rating, counting reports against the move as 0, so a
 * denial from a 5-star source costs more than one from a 1-star source. It is 5 once confirmed.
 */
export const summarizeThread = (
  thread: RumorThread,
  now: Date,
  timeZone?: string,
): ThreadSummary => {
  const { reports } = thread;
  const supporting = reports
    .filter((r) => !AGAINST.has(r.stance))
    .reduce((sum, r) => sum + r.source.rating, 0);
  const confirmed = reports.some((r) => CONFIRMED.has(r.stance));

  const daysAgo = reports.map((r) => -calendarDaysFrom(r.publishedAt, now, timeZone));
  const weeksAgo = (weeks: number) => daysAgo.filter((d) => Math.floor(d / 7) === weeks).length;

  return {
    thread,
    stage: DEAL_STAGES.findLast((s) => reports.some((r) => r.movedTo === s)) ?? 'rumor',
    confidence: confirmed ? 5 : Math.round((supporting / reports.length) * 10) / 10,
    weeklyCounts: [weeksAgo(3), weeksAgo(2), weeksAgo(1), weeksAgo(0)],
    newCount: daysAgo.filter((d) => d === 0).length,
    // The schema guarantees at least one report, newest first.
    firstReport: reports[reports.length - 1]!,
    lastReport: reports[0]!,
  };
};

/** The tracker's UI state, from the rumors store. */
export interface TrackerUi {
  club: string | null;
  selectedId: string | null;
  showAll: boolean;
}

/**
 * Builds the tracker: threads about followed clubs, newest activity first, the club chips, and
 * the selected thread. Falls back to the first listed thread when nothing valid is selected, and
 * to every club when the picked club is no longer followed.
 */
export const buildTracker = (
  threads: RumorThread[],
  targets: FollowTarget[],
  ui: TrackerUi,
  now: Date,
  timeZone?: string,
): RumorTracker => {
  const clubs = targets.filter((t) => t.kind === 'club' && t.followedAt !== null);
  const summaries = threads
    .filter((t) => clubs.some((c) => c.name === t.club))
    .map((t) => summarizeThread(t, now, timeZone))
    .sort((a, b) => Date.parse(b.lastReport.publishedAt) - Date.parse(a.lastReport.publishedAt));
  const club = clubs.some((c) => c.name === ui.club) ? ui.club : null;
  const visible = summaries.filter((s) => club === null || s.thread.club === club);
  const threadsOf = (name: string) => summaries.filter((s) => s.thread.club === name);

  const chips: ClubChip[] = [
    { club: null, label: 'All followed', crest: null, count: summaries.length, isSelected: !club },
    ...clubs.map((c) => ({
      club: c.name,
      label: c.name,
      crest: toCrest(c),
      count: threadsOf(c.name).length,
      isSelected: club === c.name,
    })),
  ];

  return {
    trackedCount: visible.length,
    chips,
    threads: ui.showAll ? visible : visible.slice(0, THREADS_SHOWN),
    moreCount: Math.max(0, visible.length - THREADS_SHOWN),
    showAll: ui.showAll,
    club,
    selected: visible.find((s) => s.thread.id === ui.selectedId) ?? visible[0] ?? null,
  };
};

/** The Rumor tracker: threads about followed clubs, the club filter, Show more and the selection. */
export const useRumorTracker = () => {
  const query = useQuery({ queryKey: rumorsKeys.all, queryFn: rumorsService.getThreads });
  const follows = useFollowTargets();
  const club = useRumorsStore((state) => state.club);
  const selectedId = useRumorsStore((state) => state.selectedId);
  const showAll = useRumorsStore((state) => state.showAll);
  const setClub = useRumorsStore((state) => state.setClub);
  const selectThread = useRumorsStore((state) => state.selectThread);
  const toggleShowAll = useRumorsStore((state) => state.toggleShowAll);
  const now = new Date();

  return {
    ...buildTracker(query.data ?? [], follows.targets, { club, selectedId, showAll }, now),
    status:
      query.isPending || follows.status === 'loading'
        ? 'loading'
        : query.isError || follows.status === 'error'
          ? 'error'
          : 'ready',
    now,
    setClub,
    selectThread,
    toggleShowAll,
    retry: () => {
      void query.refetch();
      follows.retry();
    },
  } as const;
};

/** Everything the tracker UI needs, as returned by `useRumorTracker`. */
export type RumorTrackerState = ReturnType<typeof useRumorTracker>;
