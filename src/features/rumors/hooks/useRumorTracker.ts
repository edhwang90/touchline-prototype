import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { PATHS } from '@/config/paths';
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

/**
 * What the tracker covers: threads about a followed club, or a club in a followed league (a club's
 * `detail` is its domestic league).
 */
const followedScope = (targets: FollowTarget[]) => {
  const leagueOf = new Map(targets.filter((t) => t.kind === 'club').map((t) => [t.name, t.detail]));
  const leagues = new Set(leagueOf.values());
  // shortcut: no club's detail is the Champions League, so it covers nothing here; it would need
  // each club's competitions (from `matches`) to cover the clubs playing in it.
  const followed = targets.filter(
    (t) => t.followedAt !== null && (t.kind === 'club' || leagues.has(t.name)),
  );
  const isAbout = (club: string, name: string) => club === name || leagueOf.get(club) === name;
  return {
    followed,
    isAbout,
    includes: (club: string) => followed.some((f) => isAbout(club, f.name)),
  };
};

/** The tracker's UI state, from the rumors store. */
export interface TrackerUi {
  club: string | null;
  selectedId: string | null;
  showAll: boolean;
}

/**
 * Builds the tracker: threads about what's followed, newest activity first, the chips, and
 * the selected thread. Falls back to the first listed thread when nothing valid is selected, and
 * to everything followed when the picked chip no longer is.
 */
export const buildTracker = (
  threads: RumorThread[],
  targets: FollowTarget[],
  ui: TrackerUi,
  now: Date,
  timeZone?: string,
): RumorTracker => {
  const scope = followedScope(targets);
  const summaries = threads
    .filter((t) => scope.includes(t.club))
    .map((t) => summarizeThread(t, now, timeZone))
    .sort((a, b) => Date.parse(b.lastReport.publishedAt) - Date.parse(a.lastReport.publishedAt));
  const club = scope.followed.some((f) => f.name === ui.club) ? ui.club : null;
  const visible = summaries.filter((s) => club === null || scope.isAbout(s.thread.club, club));
  const threadsOf = (name: string) => summaries.filter((s) => scope.isAbout(s.thread.club, name));

  const chips: ClubChip[] = [
    { club: null, label: 'All followed', crest: null, count: summaries.length, isSelected: !club },
    ...scope.followed.map((c) => ({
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

/**
 * Finds the thread the tracker covers that has a report at this URL, and whether it's listed
 * only after Show more. Null when there's none.
 */
export const findLinkedThread = (
  threads: RumorThread[],
  targets: FollowTarget[],
  reportUrl: string,
  now: Date,
): { id: string; showAll: boolean } | null => {
  const listed = buildTracker(
    threads,
    targets,
    { club: null, selectedId: null, showAll: true },
    now,
  );
  const index = listed.threads.findIndex((s) => s.thread.reports.some((r) => r.url === reportUrl));
  if (index < 0) return null;
  return { id: listed.threads[index]!.thread.id, showAll: index >= THREADS_SHOWN };
};

/**
 * The Rumor tracker link for a story: to its thread, null when no thread the tracker covers has a
 * report at the story's URL (the tracker would have nothing to open), and undefined while the
 * threads load.
 */
export const useTrackRumorLink = (storyUrl: string | null): string | null | undefined => {
  const query = useQuery({ queryKey: rumorsKeys.all, queryFn: rumorsService.getThreads });
  const scope = followedScope(useFollowTargets().targets);
  if (!query.data) return undefined;
  const tracked = query.data.some(
    (t) => scope.includes(t.club) && t.reports.some((r) => r.url === storyUrl),
  );
  return storyUrl && tracked ? `${PATHS.rumors}?report=${encodeURIComponent(storyUrl)}` : null;
};

/**
 * The Rumor tracker: threads about followed clubs and leagues, the chips, Show more and the selection.
 * A `?report=<url>` link (Track rumor on Home) opens that report's thread, then leaves the URL.
 */
export const useRumorTracker = () => {
  const query = useQuery({ queryKey: rumorsKeys.all, queryFn: rumorsService.getThreads });
  const follows = useFollowTargets();
  const club = useRumorsStore((state) => state.club);
  const selectedId = useRumorsStore((state) => state.selectedId);
  const showAll = useRumorsStore((state) => state.showAll);
  const setClub = useRumorsStore((state) => state.setClub);
  const selectThread = useRumorsStore((state) => state.selectThread);
  const toggleShowAll = useRumorsStore((state) => state.toggleShowAll);
  const openThread = useRumorsStore((state) => state.openThread);
  const [searchParams, setSearchParams] = useSearchParams();
  const reportUrl = searchParams.get('report');
  const now = new Date();

  // The link waits for fresh threads and the follows, then opens its thread once. Cached threads
  // from an earlier visit may predate the thread it names.
  const isSettled = query.data !== undefined && !query.isFetching && follows.status === 'ready';
  useEffect(() => {
    if (!reportUrl || !isSettled) return;
    const linked = findLinkedThread(query.data, follows.targets, reportUrl, new Date());
    if (linked) openThread(linked.id, linked.showAll);
    setSearchParams({}, { replace: true });
  }, [reportUrl, isSettled, query.data, follows.targets, openThread, setSearchParams]);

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
