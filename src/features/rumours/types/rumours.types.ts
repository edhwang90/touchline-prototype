import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type { rumourReportSchema, rumourThreadSchema } from '../schemas/rumourThread.schema';

/** A rumour thread with its reports, newest first. */
export type RumourThread = z.infer<typeof rumourThreadSchema>;

/** One report in a rumour thread. */
export type RumourReport = z.infer<typeof rumourReportSchema>;

/** How far a deal has got. */
export type DealStage = NonNullable<RumourReport['movedTo']>;

/** What a report says about its thread. */
export type ReportStance = RumourReport['stance'];

/** A thread plus everything the tracker works out from its reports. */
export interface ThreadSummary {
  thread: RumourThread;
  /** Set by the newest report that moved the deal; "rumour" until one does. */
  stage: DealStage;
  /** 0–5, one decimal. Weighted by source ratings; 5 once the deal is confirmed. */
  confidence: number;
  /** Reports per week, oldest to newest: 3 weeks ago, 2 weeks ago, last week, this week. */
  weeklyCounts: [number, number, number, number];
  /** Reports published today. */
  newCount: number;
  firstReport: RumourReport;
  lastReport: RumourReport;
}

/** One club filter chip. `club` is null for "All followed". */
export interface ClubChip {
  club: string | null;
  label: string;
  crest: Crest | null;
  count: number;
  isSelected: boolean;
}

/** The threads for one followed club, as listed on the left. */
export interface ClubGroup {
  club: string;
  crest: Crest;
  /** Every thread for the club, shown or not. */
  count: number;
  /** The threads shown: the first few, or all of them once expanded. */
  threads: ThreadSummary[];
  /** Threads past the first few, behind Show more. 0 when they all fit. */
  moreCount: number;
  isExpanded: boolean;
}

/** Everything the tracker shows, worked out from the threads, follows and UI state. */
export interface RumourTracker {
  /** Threads shown for the current club filter. */
  trackedCount: number;
  chips: ClubChip[];
  groups: ClubGroup[];
  /** The club picked in the chips, or null for all followed clubs. */
  club: string | null;
  selected: ThreadSummary | null;
}
