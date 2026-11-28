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
});
