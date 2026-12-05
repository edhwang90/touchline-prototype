import { z } from 'zod';

/** How far a deal has got, in order. */
export const DEAL_STAGES = ['rumor', 'interest', 'talks', 'fee_agreed', 'signed'] as const;

/** What a report says about the thread it belongs to. */
export const REPORT_STANCES = [
  'first_report',
  'supports',
  'new_detail',
  'disputes',
  'denies',
  'confirms',
  'fee_agreed',
] as const;

/** Display names for deal stages. */
export const STAGE_LABEL: Record<(typeof DEAL_STAGES)[number], string> = {
  rumor: 'Rumor',
  interest: 'Interest',
  talks: 'Talks',
  fee_agreed: 'Fee agreed',
  signed: 'Signed',
};

/** Display names for report stances. */
export const STANCE_LABEL: Record<(typeof REPORT_STANCES)[number], string> = {
  first_report: 'First report',
  supports: 'Supports',
  new_detail: 'New detail',
  disputes: 'Disputes',
  denies: 'Denies',
  confirms: 'Confirms',
  fee_agreed: 'Fee agreed',
};

/** "Inbound · January window" parts for a thread. */
export const DIRECTION_LABEL = { inbound: 'Inbound', outbound: 'Outbound' } as const;
export const WINDOW_LABEL = { january: 'January window', summer: 'Summer window' } as const;

/** One report in a rumor thread, as the app uses it (camelCase). */
export const rumorReportSchema = z.object({
  id: z.string().min(1),
  publishedAt: z.iso.datetime({ offset: true }),
  source: z.object({
    name: z.string().min(1),
    rating: z.number().int().min(1).max(5),
  }),
  stance: z.enum(REPORT_STANCES),
  /** The stage this report moved the deal to, or null when it didn't move it. */
  movedTo: z.enum(DEAL_STAGES).nullable(),
  claim: z.string().min(1),
  /** The article the report comes from. http(s) only, since the timeline links to it. */
  url: z.url({ protocol: /^https?$/ }),
});

/** A rumor thread: every report about one possible move. Services parse every row with this. */
export const rumorThreadSchema = z.object({
  id: z.string().min(1),
  club: z.string().min(1),
  direction: z.enum(['inbound', 'outbound']),
  window: z.enum(['january', 'summer']),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** Newest first. A thread only exists once something has been reported. */
  reports: z.array(rumorReportSchema).min(1),
});
