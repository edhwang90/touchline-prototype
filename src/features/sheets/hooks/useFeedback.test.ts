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
      // Cards use the short labels picked for these questions.
      { label: 'App usefulness', value: '7.6', unit: 'average out of 10' },
      { label: 'Overall feeling', value: '4.1', unit: 'average out of 5' },
    ]);
  });

  it('counts responses per day for the last 30 days, ending today', () => {
    const perDay = feedbackDashboardFixture.perDay ?? [];
    expect(perDay).toHaveLength(30);
    expect(perDay[0]).toEqual({ label: '30 Oct', count: 0 });
    expect(perDay.at(-1)).toEqual({ label: '28 Nov', count: 2 });
    expect(perDay.reduce((sum, bar) => sum + bar.count, 0)).toBe(14);
  });

  it('charts each question its own way, in the form’s order', () => {
    const charts = feedbackDashboardFixture.breakdowns.map((b) => `${b.chart}: ${b.question}`);
    expect(charts).toEqual([
      'column: How useful does this app feel?',
      'pie: What are you most interested in, regarding soccer?',
      'wordcloud: What else would you like to see?',
      'column: What is your overall feeling about this app?',
    ]);
  });

  it('draws a rating’s whole scale in order, zeros included', () => {
    const feeling = feedbackDashboardFixture.breakdowns[3];
    expect(feeling?.bars).toEqual([
      { label: '1', count: 0 },
      { label: '2', count: 1 },
      { label: '3', count: 2 },
      { label: '4', count: 6 },
      { label: '5', count: 5 },
    ]);
    // A rating past 5 is out of 10.
    expect(feedbackDashboardFixture.breakdowns[0]?.bars).toHaveLength(10);
  });

  it('slices the interest question in the order options were first picked', () => {
    const pie = feedbackDashboardFixture.breakdowns[1];
    expect(pie?.bars.map((bar) => `${bar.label} ${bar.count}`)).toEqual([
      'Active Games 4',
      'General News 4',
      'Rumors and Gossip 3',
      'Scheduled Games 3',
    ]);
  });

  it('clouds the words of written answers by how many responses use them', () => {
    const words = feedbackDashboardFixture.breakdowns[2]?.bars ?? [];
    expect(words.slice(0, 5).map((w) => `${w.label} ${w.count}`)).toEqual([
      'clubs 2',
      'scores 2',
      'transfer 2',
      'rumors 2',
      'goal 1',
    ]);
    // Filler words, and anything under three letters, say nothing.
    const labels = words.map((w) => w.label);
    for (const filler of ['more', 'the', 'for', "don't", 'a', 'i']) {
      expect(labels).not.toContain(filler);
    }
  });

  it('pies the interest question even before answers repeat, and folds past six into Other', () => {
    const interest = 'What are you most interested in, regarding soccer?';
    // The real sheet: four answers, all different, which on their own would read as text.
    const four = ['General News', 'Active Games', 'Rumors and Gossip', 'Scheduled Games'];
    const early = buildFeedbackDashboard(
      { columns: [interest], rows: four.map((a) => [a]) },
      FEEDBACK_NOW,
      'UTC',
    );
    expect(early.breakdowns).toMatchObject([{ chart: 'pie', question: interest }]);

    const eight = ['A', 'B', 'B', 'C', 'C', 'C', 'D', 'E', 'F', 'G', 'H'].map((a) => [a]);
    const folded = buildFeedbackDashboard({ columns: [interest], rows: eight }, FEEDBACK_NOW);
    expect(folded.breakdowns[0]?.bars.map((b) => `${b.label} ${b.count}`)).toEqual([
      'A 1',
      'B 2',
      'C 3',
      'D 1',
      'E 1',
      'Other 3',
    ]);
  });

  it('still bars any other multiple-choice question, most picked first', () => {
    const sheet = { columns: ['About'], rows: [['Bug'], ['Idea'], ['Bug'], ['Idea'], ['Bug']] };
    expect(buildFeedbackDashboard(sheet, FEEDBACK_NOW).breakdowns).toEqual([
      {
        question: 'About',
        chart: 'bar',
        bars: [
          { label: 'Bug', count: 3 },
          { label: 'Idea', count: 2 },
        ],
      },
    ]);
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
  });
});

describe('useFeedback', () => {
  it('loads the mock sheet into a dashboard', async () => {
    const { result } = renderHook(() => useFeedback(), { wrapper: createQueryWrapper() });
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    if (result.current.status !== 'ready') return;
    expect(result.current.dashboard.total).toBe(14);
    expect(result.current.dashboard.breakdowns).toHaveLength(4);
  });
});
