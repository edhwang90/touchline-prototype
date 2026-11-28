import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { paginate } from '@/features/settings';
import type { FeedbackState } from '../../hooks/useFeedback';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import { FeedbackDashboard } from './FeedbackDashboard';

const ready = (page = 0): FeedbackState & { status: 'ready' } => ({
  status: 'ready',
  dashboard: feedbackDashboardFixture,
  responseRows: feedbackDashboardFixture.responses.rows.slice(page * 5, page * 5 + 5),
  pagination: paginate(feedbackDashboardFixture.responses.rows.length, page),
  setPage: vi.fn(),
});

describe('FeedbackDashboard', () => {
  it('leads with the headline numbers', () => {
    render(<FeedbackDashboard feedback={ready()} />);
    const stats = screen.getByRole('list', { name: 'Feedback at a glance' });
    expect(
      within(stats)
        .getAllByRole('listitem')
        .map((tile) => tile.textContent),
    ).toEqual(['Responses14', 'Last 7 days8', 'How would you rate Touchline?4.1average out of 5']);
  });

  it('draws a chart for the days and for each rating or choice question', () => {
    render(<FeedbackDashboard feedback={ready()} />);
    expect(
      screen.getByRole('figure', { name: 'Responses per day, last 30 days' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('figure', { name: 'How would you rate Touchline?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('figure', { name: 'What is your feedback about?' }),
    ).toBeInTheDocument();
  });

  it('lists written responses newest first, five to a page', async () => {
    const feedback = ready();
    render(<FeedbackDashboard feedback={feedback} />);
    const table = within(screen.getByRole('region', { name: 'Written responses' })).getByRole(
      'table',
    );
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(6);
    expect(rows[1]).toHaveTextContent('Sat 28 Nov 15:42Found a typo on the privacy page.');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(feedback.setPage).toHaveBeenCalledWith(1);
  });

  it('says when it is loading, empty, or failed, and retries', async () => {
    const { rerender } = render(<FeedbackDashboard feedback={{ status: 'loading' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading feedback…');

    const empty = { ...feedbackDashboardFixture, total: 0 };
    rerender(<FeedbackDashboard feedback={{ ...ready(), dashboard: empty }} />);
    expect(screen.getByText(/No feedback yet/)).toBeInTheDocument();

    const retry = vi.fn();
    rerender(
      <FeedbackDashboard
        feedback={{ status: 'error', message: 'Only the admin can read feedback.', retry }}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Couldn’t load feedback. Only the admin can read feedback.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
});
