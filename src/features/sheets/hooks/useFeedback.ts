import { useQuery } from '@tanstack/react-query';
import { type Pagination, usePager } from '@/features/settings';
import { useUiStore } from '@/store';
import { formatDayMonth, formatStoryDate } from '@/utils/dateFormatter';
import { sheetsService } from '../services/sheetsService';
import type {
  Bar,
  Breakdown,
  ColumnKind,
  FeedbackDashboard,
  FeedbackStat,
  Sheet,
} from '../types/sheets.types';

/** Query keys for the feedback sheet. */
export const feedbackKeys = {
  all: ['feedback'] as const,
};

/** Days the responses-per-day chart covers, ending today. */
export const PER_DAY_DAYS = 30;

/** Most options a multiple-choice question can have and still get a chart. */
const MAX_CHOICES = 8;

const DAY_MS = 86_400_000;

const TIMESTAMP =
  /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

/**
 * A timestamp the way Tally writes one ("2026-11-28 10:15:30", in UTC), or null for any other
 * text. shortcut: only ISO-style dates count, add other formats when a sheet uses them.
 */
export const parseTimestamp = (value: string): Date | null => {
  const match = TIMESTAMP.exec(value);
  if (!match) return null;
  const iso = value.replace(' ', 'T');
  const date = new Date(match[1] || iso.length === 10 ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Column kinds in the order they're tried. The first whose test passes wins; the rest is text. */
const COLUMN_KINDS: { kind: ColumnKind; test: (title: string, answers: string[]) => boolean }[] = [
  // Tally's Submission ID and Respondent ID, and columns nobody answered: nothing to show.
  { kind: 'hidden', test: (title, answers) => /\bid$/i.test(title) || answers.length === 0 },
  { kind: 'date', test: (_, answers) => answers.every((a) => parseTimestamp(a) !== null) },
  { kind: 'rating', test: (_, answers) => answers.every((a) => /^(?:10|\d)$/.test(a)) },
  // A few options, each picked twice on average. Free text rarely repeats like that.
  {
    kind: 'choice',
    test: (_, answers) => {
      const options = new Set(answers).size;
      return options <= MAX_CHOICES && options * 2 <= answers.length;
    },
  },
];

/** How the dashboard shows a column, from its title and its non-empty answers. */
export const classifyColumn = (title: string, answers: string[]): ColumnKind =>
  COLUMN_KINDS.find(({ test }) => test(title, answers))?.kind ?? 'text';

// A rating's scale: from 0 when anyone gave 0, else 1, up to 5, or to 10 when anyone went past 5.
const ratingScale = (answers: string[]) => {
  const values = answers.map(Number);
  const low = values.includes(0) ? 0 : 1;
  const high = values.some((v) => v > 5) ? 10 : 5;
  return { values, low, high };
};

const ratingBars = (answers: string[]): Bar[] => {
  const { values, low, high } = ratingScale(answers);
  return Array.from({ length: high - low + 1 }, (_, i) => ({
    label: String(low + i),
    count: values.filter((v) => v === low + i).length,
  }));
};

// Most picked first. Ties keep the order people first picked them in (the sort is stable).
const choiceBars = (answers: string[]): Bar[] => {
  const counts = new Map<string, number>();
  for (const answer of answers) counts.set(answer, (counts.get(answer) ?? 0) + 1);
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
};

// "2026-11-28": a calendar day in the user's time zone. en-CA writes dates year first.
const dayKey = (date: Date, timeZone: string | undefined) =>
  new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(date);

const perDayBars = (dates: Date[], now: Date, timeZone: string | undefined): Bar[] => {
  // Steps back from today at noon UTC, which has no daylight-saving jumps, so no day repeats.
  const today = Date.parse(`${dayKey(now, timeZone)}T12:00:00Z`);
  const days = Array.from({ length: PER_DAY_DAYS }, (_, i) =>
    new Date(today - (PER_DAY_DAYS - 1 - i) * DAY_MS).toISOString(),
  );
  const counts = new Map(days.map((day) => [day.slice(0, 10), 0]));
  for (const date of dates) {
    const key = dayKey(date, timeZone);
    const count = counts.get(key);
    if (count !== undefined) counts.set(key, count + 1);
  }
  return days.map((day) => ({
    label: formatDayMonth(day, 'UTC'),
    count: counts.get(day.slice(0, 10)) ?? 0,
  }));
};

const formatCount = (count: number) => count.toLocaleString('en-GB');

/**
 * Works out the Feedback dashboard from the sheet: headline numbers, responses per day, a chart
 * per rating or multiple-choice question, and the written answers, newest first. Days and times
 * are in `timeZone`, or the device's when it's undefined.
 */
export const buildFeedbackDashboard = (
  sheet: Sheet,
  now: Date,
  timeZone?: string,
): FeedbackDashboard => {
  const columns = sheet.columns.map((title, index) => {
    const answers = sheet.rows.map((row) => row[index] ?? '').filter((a) => a !== '');
    return { title, index, answers, kind: classifyColumn(title, answers) };
  });
  const cell = (row: string[], index: number) => row[index] ?? '';

  // The first date column says when each response came in, like Tally's "Submitted at".
  const when = columns.find((c) => c.kind === 'date');
  const dateOf = (row: string[]) => (when ? parseTimestamp(cell(row, when.index)) : null);
  const dates = sheet.rows.map(dateOf).filter((d) => d !== null);
  // Newest first. Without dates, the order the form added them in, reversed.
  const newestFirst = when
    ? sheet.rows.toSorted((a, b) => (dateOf(b)?.getTime() ?? 0) - (dateOf(a)?.getTime() ?? 0))
    : sheet.rows.toReversed();

  const ratings = columns.filter((c) => c.kind === 'rating');
  const stats: FeedbackStat[] = [
    { label: 'Responses', value: formatCount(sheet.rows.length), unit: null },
    ...(when
      ? [
          {
            label: 'Last 7 days',
            value: formatCount(
              dates.filter((d) => now.getTime() - d.getTime() < 7 * DAY_MS).length,
            ),
            unit: null,
          },
        ]
      : []),
    ...ratings.map((c) => {
      const { values, high } = ratingScale(c.answers);
      const average = values.reduce((sum, v) => sum + v, 0) / values.length;
      return { label: c.title, value: average.toFixed(1), unit: `average out of ${high}` };
    }),
  ];

  const breakdowns: Breakdown[] = columns.flatMap((c): Breakdown[] => {
    if (c.kind === 'rating')
      return [{ question: c.title, kind: 'rating', bars: ratingBars(c.answers) }];
    if (c.kind === 'choice')
      return [{ question: c.title, kind: 'choice', bars: choiceBars(c.answers) }];
    return [];
  });

  const written = columns.filter((c) => c.kind === 'text' || (c.kind === 'date' && c !== when));
  const responses = {
    columns: [...(when ? ['Submitted'] : []), ...written.map((c) => c.title)],
    rows: newestFirst
      .filter((row) => written.some((c) => cell(row, c.index) !== ''))
      .map((row) => {
        const date = dateOf(row);
        const submitted = date ? formatStoryDate(date.toISOString(), timeZone) : null;
        return [
          ...(when ? [submitted ? `${submitted.day} ${submitted.time}` : ''] : []),
          ...written.map((c) => cell(row, c.index)),
        ];
      }),
  };

  return {
    total: sheet.rows.length,
    stats,
    perDay: when ? perDayBars(dates, now, timeZone) : null,
    breakdowns,
    responses,
  };
};

/** What the Feedback dashboard shows: loading, why it failed, or the dashboard and a page of responses. */
export type FeedbackState =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'ready';
      dashboard: FeedbackDashboard;
      /** The current page of `dashboard.responses.rows`. */
      responseRows: string[][];
      pagination: Pagination;
      setPage: (page: number) => void;
    };

/** The admin's Feedback dashboard, read from the feedback Google Sheet. */
export const useFeedback = (): FeedbackState => {
  const query = useQuery({ queryKey: feedbackKeys.all, queryFn: sheetsService.getFeedback });
  const timeZone = useUiStore((state) => state.timeZone) ?? undefined;
  const dashboard = query.data ? buildFeedbackDashboard(query.data, new Date(), timeZone) : null;
  const pager = usePager('feedback', dashboard?.responses.rows ?? []);

  if (query.isPending) return { status: 'loading' };
  if (!dashboard) {
    return {
      status: 'error',
      message: query.error?.message ?? 'Something went wrong',
      retry: () => void query.refetch(),
    };
  }
  return {
    status: 'ready',
    dashboard,
    responseRows: pager.rows,
    pagination: pager.pagination,
    setPage: pager.setPage,
  };
};
