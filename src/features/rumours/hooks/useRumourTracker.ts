import { useQuery } from '@tanstack/react-query';
import { type FollowTarget, toCrest, useFollowTargets } from '@/features/following';
import { useRumoursStore } from '@/store';
import { calendarDaysFrom } from '@/utils';
import { rumoursService } from '../services/rumoursService';
import type {
  ClubChip,
  ClubGroup,
  ReportStance,
  RumourThread,
  RumourTracker,
  ThreadSummary,
} from '../types/rumours.types';

/** Query keys for rumour threads. */
export const rumoursKeys = {
  all: ['rumours'] as const,
};

/** Threads listed per club before Show more. */
export const THREADS_PER_CLUB = 3;

const AGAINST: ReadonlySet<ReportStance> = new Set(['denies', 'disputes']);
const CONFIRMED: ReadonlySet<ReportStance> = new Set(['confirms', 'fee_agreed']);

/**
 * Works out a thread's stage, confidence and report counts from its reports.
 * Confidence is the average source rating, counting reports against the move as 0, so a
 * denial from a 5-star source costs more than one from a 1-star source. It is 5 once confirmed.
 */
export const summarizeThread = (
  thread: RumourThread,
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
    stage: reports.find((r) => r.movedTo)?.movedTo ?? 'rumour',
    confidence: confirmed ? 5 : Math.round((supporting / reports.length) * 10) / 10,
    weeklyCounts: [weeksAgo(3), weeksAgo(2), weeksAgo(1), weeksAgo(0)],
    newCount: daysAgo.filter((d) => d === 0).length,
    // The schema guarantees at least one report, newest first.
    firstReport: reports[reports.length - 1]!,
    lastReport: reports[0]!,
  };
};

/** The tracker's UI state, from the rumours store. */
export interface TrackerUi {
  club: string | null;
  selectedId: string | null;
  expandedClubs: string[];
}

/**
 * Builds the tracker: threads about followed clubs, newest activity first, as club chips and
 * per-club groups, plus the selected thread. Falls back to the first listed thread when nothing
 * valid is selected, and to every club when the picked club is no longer followed.
 */
export const buildTracker = (
  threads: RumourThread[],
  targets: FollowTarget[],
  ui: TrackerUi,
  now: Date,
  timeZone?: string,
): RumourTracker => {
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

  const groups: ClubGroup[] = clubs
    .filter((c) => club === null || c.name === club)
    .map((c) => {
      const all = threadsOf(c.name);
      const isExpanded = ui.expandedClubs.includes(c.name);
      return {
        club: c.name,
        crest: toCrest(c),
        count: all.length,
        threads: isExpanded ? all : all.slice(0, THREADS_PER_CLUB),
        moreCount: Math.max(0, all.length - THREADS_PER_CLUB),
        isExpanded,
      };
    })
    .filter((g) => g.count > 0);

  return {
    trackedCount: visible.length,
    chips,
    groups,
    club,
    selected: visible.find((s) => s.thread.id === ui.selectedId) ?? groups[0]?.threads[0] ?? null,
  };
};

/** The Rumour tracker: threads about followed clubs, the club filter, Show more and the selection. */
export const useRumourTracker = () => {
  const query = useQuery({ queryKey: rumoursKeys.all, queryFn: rumoursService.getThreads });
  const follows = useFollowTargets();
  const club = useRumoursStore((state) => state.club);
  const selectedId = useRumoursStore((state) => state.selectedId);
  const expandedClubs = useRumoursStore((state) => state.expandedClubs);
  const setClub = useRumoursStore((state) => state.setClub);
  const selectThread = useRumoursStore((state) => state.selectThread);
  const toggleExpanded = useRumoursStore((state) => state.toggleExpanded);
  const now = new Date();

  return {
    ...buildTracker(query.data ?? [], follows.targets, { club, selectedId, expandedClubs }, now),
    status:
      query.isPending || follows.status === 'loading'
        ? 'loading'
        : query.isError || follows.status === 'error'
          ? 'error'
          : 'ready',
    now,
    setClub,
    selectThread,
    toggleExpanded,
    retry: () => {
      void query.refetch();
      follows.retry();
    },
  } as const;
};

/** Everything the tracker UI needs, as returned by `useRumourTracker`. */
export type RumourTrackerState = ReturnType<typeof useRumourTracker>;
