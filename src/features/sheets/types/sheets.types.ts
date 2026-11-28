import type { z } from 'zod';
import type { sheetSchema } from '../schemas/sheet.schema';

/** The feedback sheet: its header row, then each response with one cell per column. */
export type Sheet = z.infer<typeof sheetSchema>;

/** How the dashboard shows a column, judged from its title and its answers. */
export type ColumnKind = 'hidden' | 'date' | 'rating' | 'choice' | 'text';

/** One bar of a chart: what it counts, and how many. */
export interface Bar {
  label: string;
  count: number;
}

/** A headline number at the top of the dashboard. */
export interface FeedbackStat {
  /** e.g. "Responses", or a rating question. */
  label: string;
  /** Formatted, e.g. "1,284" or "4.1". */
  value: string;
  /** e.g. "average out of 5", or null. */
  unit: string | null;
}

/**
 * How a question's answers are drawn. column: a rating's whole scale in order. bar: options, most
 * picked first. pie: one pick per response, as shares. wordcloud: the words in written answers.
 */
export type ChartForm = 'column' | 'bar' | 'pie' | 'wordcloud';

/** A chart of the answers to one question. */
export interface Breakdown {
  question: string;
  chart: ChartForm;
  /** What each bar, slice or word counts, in the order the chart draws them. */
  bars: Bar[];
}

/** Everything the Feedback dashboard shows, worked out from the sheet. */
export interface FeedbackDashboard {
  total: number;
  stats: FeedbackStat[];
  /** Responses per day, oldest first, ending today. Null when no column holds dates. */
  perDay: Bar[] | null;
  breakdowns: Breakdown[];
}
