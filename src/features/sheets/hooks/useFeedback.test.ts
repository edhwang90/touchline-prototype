import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { FEEDBACK_NOW, feedbackDashboardFixture } from '../mocks/fixtures';
import { buildFeedbackDashboard, classifyColumn, parseTimestamp, useFeedback } from './useFeedback';

describe('parseTimestamp', () => {
  it('reads Tally’s timestamps as UTC, and keeps an explicit offset', () => {
    expect(parseTimestamp('2026-11-28 10:15:30')?.toISOString()).toBe('2026-11-28T10:15:30.000Z');
    expect(parseTimestamp('2026-11-28T10:15:30+01:00')?.toISOString()).toBe(
      '2026-11-28T09:15:30.000Z',
    );
    expect(parseTimestamp('2026-11-28')?.toISOString()).toBe('2026-11-28T00:00:00.000Z');
  });

  it('refuses numbers and words, which Date would happily parse', () => {
    expect(parseTimestamp('5')).toBeNull();
    expect(parseTimestamp('Live scores')).toBeNull();
    expect(parseTimestamp('2026-13-45')).toBeNull();
  });
});

describe('classifyColumn', () => {
  it('hides ID columns and unanswered ones', () => {
    expect(classifyColumn('Submission ID', ['mRk2Pq', 'nT7vB1'])).toBe('hidden');
    expect(classifyColumn('Anything else?', [])).toBe('hidden');
  });

  it('tells dates, ratings, choices and free text apart', () => {
    expect(classifyColumn('Submitted at', ['2026-11-05 09:12:44', '2026-11-08 18:40:02'])).toBe(
      'date',
    );
    expect(classifyColumn('Rating', ['4', '5', '10'])).toBe('rating');
    expect(classifyColumn('About', ['Bug', 'Idea', 'Bug', 'Idea'])).toBe('choice');
    // Every answer different: free text, even when short.
    expect(classifyColumn('About', ['Bug', 'Idea', 'Praise'])).toBe('text');
    expect(classifyColumn('Rating', ['4', '11'])).toBe('text');
  });
});

describe('buildFeedbackDashboard', () => {
  it('leads with the totals and each rating’s average', () => {
    expect(feedbackDashboardFixture.total).toBe(14);
    expect(feedbackDashboardFixture.stats).toEqual([
      { label: 'Responses', value: '14', unit: null },
      { label: 'Last 7 days', value: '8', unit: null },
      { label: 'How would you rate Touchline?', value: '4.1', unit: 'average out of 5' },
    ]);
  });

  it('counts responses per day for the last 30 days, ending today', () => {
    const perDay = feedbackDashboardFixture.perDay ?? [];
    expect(perDay).toHaveLength(30);
    expect(perDay[0]).toEqual({ label: '30 Oct', count: 0 });
    expect(perDay.at(-1)).toEqual({ label: '28 Nov', count: 2 });
    expect(perDay.reduce((sum, bar) => sum + bar.count, 0)).toBe(14);
  });

  it('charts a rating’s whole scale in order, and choices most picked first', () => {
    const [rating, choice] = feedbackDashboardFixture.breakdowns;
    expect(rating?.bars).toEqual([
      { label: '1', count: 0 },
      { label: '2', count: 1 },
      { label: '3', count: 2 },
      { label: '4', count: 6 },
      { label: '5', count: 5 },
    ]);
    expect(choice?.bars.map((bar) => `${bar.label} ${bar.count}`)).toEqual([
      'Live scores 4',
      'News feed 4',
      'Rumors 3',
      'Something else 3',
    ]);
  });

  it('lists written answers newest first, skipping responses with nothing written', () => {
    const { columns, rows } = feedbackDashboardFixture.responses;
    expect(columns).toEqual(['Submitted', 'Tell us more', 'Email (optional)']);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toEqual(['Sat 28 Nov 15:42', 'Found a typo on the privacy page.', '']);
    expect(rows.at(-1)?.[0]).toBe('Thu 5 Nov 09:12');
  });

  it('puts each response on its day in the user’s time zone', () => {
    const sheet = { columns: ['Submitted at'], rows: [['2026-11-28 03:00:00']] };
    const inNewYork = buildFeedbackDashboard(sheet, FEEDBACK_NOW, 'America/New_York');
    // 03:00 UTC is 22:00 the evening before in New York.
    expect(inNewYork.perDay?.at(-2)).toEqual({ label: '27 Nov', count: 1 });
    expect(inNewYork.perDay?.at(-1)).toEqual({ label: '28 Nov', count: 0 });
  });

  it('has no per-day chart or 7-day count when no column holds dates', () => {
    const sheet = { columns: ['Tell us more'], rows: [['First'], ['Second']] };
    const dashboard = buildFeedbackDashboard(sheet, FEEDBACK_NOW, 'UTC');
    expect(dashboard.perDay).toBeNull();
    expect(dashboard.stats.map((stat) => stat.label)).toEqual(['Responses']);
    // Without dates, the newest is the last row the form added.
    expect(dashboard.responses.rows).toEqual([['Second'], ['First']]);
  });
});

describe('useFeedback', () => {
  it('loads the mock sheet, then pages the written answers five at a time', async () => {
    const { result } = renderHook(() => useFeedback(), { wrapper: createQueryWrapper() });
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    if (result.current.status !== 'ready') return;
    expect(result.current.dashboard.total).toBe(14);
    expect(result.current.responseRows).toHaveLength(5);
    expect(result.current.pagination).toMatchObject({ page: 0, pageCount: 2, total: 10 });
  });
});
