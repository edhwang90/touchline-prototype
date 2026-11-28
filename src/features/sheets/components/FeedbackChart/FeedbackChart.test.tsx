import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FeedbackChart } from './FeedbackChart';

const BARS = [
  { label: 'Live scores', count: 4 },
  { label: 'Rumors', count: 3 },
];

describe('FeedbackChart', () => {
  it('names the chart by its title', () => {
    render(
      <FeedbackChart
        title="What is your feedback about?"
        type="bar"
        barLabel="Answer"
        bars={BARS}
      />,
    );
    expect(
      screen.getByRole('figure', { name: 'What is your feedback about?' }),
    ).toBeInTheDocument();
  });

  it('shows the same numbers as a table', async () => {
    render(
      <FeedbackChart
        title="What is your feedback about?"
        type="bar"
        barLabel="Answer"
        bars={BARS}
      />,
    );
    await userEvent.click(screen.getByText('Show as table'));
    const table = screen.getByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'Answer' })).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: 'Live scores 4' })).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: 'Rumors 3' })).toBeInTheDocument();
  });

  // jsdom measures no text, so slice labels and word placement are checked in a browser instead.
  it('draws a pie with a legend of its options, and the counts as a table', async () => {
    const { container } = render(
      <FeedbackChart title="Interests" type="pie" barLabel="Answer" bars={BARS} />,
    );
    expect(screen.getByRole('figure', { name: 'Interests' })).toHaveClass('feedback-chart-pie');
    expect(container.querySelector('.highcharts-pie-series')).toBeInTheDocument();
    expect(container.querySelector('.highcharts-legend')).toHaveTextContent('Live scoresRumors');
    await userEvent.click(screen.getByText('Show as table'));
    expect(screen.getByRole('row', { name: 'Live scores 4' })).toBeInTheDocument();
  });

  it('draws a word cloud, with each word’s count as a table', async () => {
    const words = [
      { label: 'transfers', count: 3 },
      { label: 'alerts', count: 1 },
    ];
    const { container } = render(
      <FeedbackChart title="What else?" type="wordcloud" barLabel="Word" bars={words} />,
    );
    expect(screen.getByRole('figure', { name: 'What else?' })).toHaveClass(
      'feedback-chart-wordcloud',
    );
    expect(container.querySelector('.highcharts-wordcloud-series')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Show as table'));
    expect(screen.getByRole('columnheader', { name: 'Word' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'transfers 3' })).toBeInTheDocument();
  });
});
