import { useQuery } from '@tanstack/react-query';
import { useUiStore } from '@/store';
import { formatDayMonth } from '@/utils/dateFormatter';
import { sheetsService } from '../services/sheetsService';
import type {
  Bar,
  Breakdown,
  ChartForm,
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

/** Most slices a pie draws. Past it, the least picked options fold into "Other". */
export const MAX_SLICES = 6;

/** Most words a word cloud draws. */
const MAX_WORDS = 60;

/**
 * Settings picked by hand for questions on the feedback form, by their exact title in the sheet:
 * a chart, and a short label for the question's stat card. A question renamed in Tally loses them
 * and falls back to the chart its answers suggest, under its full title.
 */
const QUESTIONS: Record<string, { chart?: 'pie' | 'wordcloud'; card?: string }> = {
  'How useful does this app feel?': { card: 'App usefulness' },
  'What are you most interested in, regarding soccer?': { chart: 'pie' },
  'What else would you like to see?': { chart: 'wordcloud' },
  'What is your overall feeling about this app?': { card: 'Overall feeling' },
};

// Words of three letters or more that say nothing about what someone wants, and the question's own.
const STOP_WORDS = new Set([
  'about',
  'all',
  'also',
  'and',
  'any',
  'are',
  'but',
  'can',
  'could',
  'for',
  'from',
  'get',
  'have',
  'into',
  'its',
  'just',
  'like',
  'more',
  'not',
  'our',
  'see',
  'some',
  'that',
  'the',
  'their',
  'them',
  'there',
  'this',
  'was',
  'what',
  'when',
  'which',
  'with',
  'would',
  'you',
  'your',
  "don't",
  "i'd",
  "i'm",
  "it's",
]);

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

// Each answer and how many gave it, in the order people first gave them.
const countAnswers = (answers: string[]): Bar[] => {
  const counts = new Map<string, number>();
  for (const answer of answers) counts.set(answer, (counts.get(answer) ?? 0) + 1);
  return [...counts].map(([label, count]) => ({ label, count }));
};

// Most picked first. Ties keep the order people first picked them in (the sort is stable).
const choiceBars = (answers: string[]): Bar[] =>
  countAnswers(answers).sort((a, b) => b.count - a.count);

// Slices in the order people first picked them, so each option keeps its color as answers come
// in. Past MAX_SLICES, the least picked fold into "Other", drawn last.
const pieBars = (answers: string[]): Bar[] => {
  const options = countAnswers(answers);
  if (options.length <= MAX_SLICES) return options;
  const kept = new Set(
    choiceBars(answers)
      .slice(0, MAX_SLICES - 1)
      .map((option) => option.label),
  );
  const other = options
    .filter((option) => !kept.has(option.label))
    .reduce((sum, option) => sum + option.count, 0);
  return [...options.filter((option) => kept.has(option.label)), { label: 'Other', count: other }];
};

// How many responses use each word, most used first, so one long answer can't fill the cloud.
const wordBars = (answers: string[]): Bar[] => {
  const words = answers.flatMap((answer) => [
    ...new Set(
      answer
        .toLowerCase()
        .replaceAll('’', "'")
        .match(/[\p{L}\p{N}']+/gu) ?? [],
    ),
  ]);
  return choiceBars(words.filter((word) => word.length > 2 && !STOP_WORDS.has(word))).slice(
    0,
    MAX_WORDS,
  );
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
 * Works out the Feedback dashboard from the sheet: headline numbers, responses per day, and a
 * chart per question (hand-picked in QUESTIONS, or a rating's columns and a choice's bars).
 * Days are in `timeZone`, or the device's when it's undefined.
 */
export const buildFeedbackDashboard = (
  sheet: Sheet,
  now: Date,
  timeZone?: string,
): FeedbackDashboard => {
  const columns = sheet.columns.map((title, index) => {
    const answers = sheet.rows.map((row) => row[index] ?? '').filter((a) => a !== '');
    const picked = answers.length > 0 ? QUESTIONS[title]?.chart : undefined;
    return { title, index, answers, kind: classifyColumn(title, answers), picked };
  });
  const cell = (row: string[], index: number) => row[index] ?? '';

  // The first date column says when each response came in, like Tally's "Submitted at".
  const when = columns.find((c) => c.kind === 'date');
  const dateOf = (row: string[]) => (when ? parseTimestamp(cell(row, when.index)) : null);
  const dates = sheet.rows.map(dateOf).filter((d) => d !== null);

  const ratings = columns.filter((c) => c.kind === 'rating' && !c.picked);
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
      const label = QUESTIONS[c.title]?.card ?? c.title;
      return { label, value: average.toFixed(1), unit: `average out of ${high}` };
    }),
  ];

  const breakdowns: Breakdown[] = columns.flatMap((c): Breakdown[] => {
    const chart = (form: ChartForm, bars: Bar[]) =>
      bars.length > 0 ? [{ question: c.title, chart: form, bars }] : [];
    if (c.picked === 'pie') return chart('pie', pieBars(c.answers));
    if (c.picked === 'wordcloud') return chart('wordcloud', wordBars(c.answers));
    if (c.kind === 'rating') return chart('column', ratingBars(c.answers));
    if (c.kind === 'choice') return chart('bar', choiceBars(c.answers));
    return [];
  });

  return {
    total: sheet.rows.length,
    stats,
    perDay: when ? perDayBars(dates, now, timeZone) : null,
    breakdowns,
  };
};

/** What the Feedback dashboard shows: loading, why it failed, or the dashboard. */
export type FeedbackState =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; dashboard: FeedbackDashboard };

/** The admin's Feedback dashboard, read from the feedback Google Sheet. */
export const useFeedback = (): FeedbackState => {
  const query = useQuery({ queryKey: feedbackKeys.all, queryFn: sheetsService.getFeedback });
  const timeZone = useUiStore((state) => state.timeZone) ?? undefined;
  const dashboard = query.data ? buildFeedbackDashboard(query.data, new Date(), timeZone) : null;

  if (query.isPending) return { status: 'loading' };
  if (!dashboard) {
    return {
      status: 'error',
      message: query.error?.message ?? 'Something went wrong',
      retry: () => void query.refetch(),
    };
  }
  return { status: 'ready', dashboard };
};
