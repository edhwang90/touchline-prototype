import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type { rumorReportSchema, rumorThreadSchema } from '../schemas/rumorThread.schema';

/** A rumor thread with its reports, newest first. */
export type RumorThread = z.infer<typeof rumorThreadSchema>;

/** One report in a rumor thread. */
export type RumorReport = z.infer<typeof rumorReportSchema>;

/** How far a deal has got. */
export type DealStage = NonNullable<RumorReport['movedTo']>;

/** What a report says about its thread. */
export type ReportStance = RumorReport['stance'];

/** A thread plus everything the tracker works out from its reports. */
export interface ThreadSummary {
  thread: RumorThread;
  /** The furthest stage any report moved the deal to; "rumor" until one does. */
  stage: DealStage;
  /** 0–5, one decimal. Weighted by source ratings; 5 once the deal is confirmed. */
  confidence: number;
  /** Reports per week, oldest to newest: 3 weeks ago, 2 weeks ago, last week, this week. */
  weeklyCounts: [number, number, number, number];
  /** Reports published today. */
  newCount: number;
  firstReport: RumorReport;
  lastReport: RumorReport;
}

/** One club filter chip. `club` is null for "All followed". */
export interface ClubChip {
  club: string | null;
  label: string;
  crest: Crest | null;
  count: number;
  isSelected: boolean;
}

/** Everything the tracker shows, worked out from the threads, follows and UI state. */
export interface RumorTracker {
  /** Threads for the current club filter, listed or not. */
  trackedCount: number;
  chips: ClubChip[];
  /** The threads listed, newest activity first: the first few, or all of them after Show more. */
  threads: ThreadSummary[];
  /** Threads past the first few, behind Show more. 0 when they all fit. */
  moreCount: number;
  showAll: boolean;
  /** The club or league picked in the chips, or null for everything followed. */
  club: string | null;
  selected: ThreadSummary | null;
}
