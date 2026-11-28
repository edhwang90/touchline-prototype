import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { FeedbackState } from '../../hooks/useFeedback';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import { FeedbackDashboard } from './FeedbackDashboard';

const ready = (dashboard = feedbackDashboardFixture): FeedbackState => ({
  status: 'ready',
  dashboard,
});

describe('FeedbackDashboard', () => {
  it('leads with the headline numbers', () => {
    render(<FeedbackDashboard feedback={ready()} />);
    const stats = screen.getByRole('list', { name: 'Feedback at a glance' });
    expect(
      within(stats)
        .getAllByRole('listitem')
        .map((tile) => tile.textContent),
    ).toEqual([
      'Responses14',
      'Last 7 days8',
      'App usefulness7.6average out of 10',
      'Overall feeling4.1average out of 5',
    ]);
  });

  it('draws a chart for the days and for each question', () => {
    render(<FeedbackDashboard feedback={ready()} />);
    expect(screen.getAllByRole('figure').map((figure) => figure.getAttribute('class'))).toEqual([
      'feedback-chart feedback-chart-column',
      'feedback-chart feedback-chart-column',
      'feedback-chart feedback-chart-pie',
      'feedback-chart feedback-chart-wordcloud',
      'feedback-chart feedback-chart-column',
    ]);
    for (const name of [
      'Responses per day, last 30 days',
      'How useful does this app feel?',
      'What are you most interested in, regarding soccer?',
      'What else would you like to see?',
      'What is your overall feeling about this app?',
    ]) {
      expect(screen.getByRole('figure', { name })).toBeInTheDocument();
    }
    // The written answers are in the word cloud, not listed in a table of their own.
    expect(screen.queryByRole('region', { name: 'Written responses' })).not.toBeInTheDocument();
  });

  it('says when it is loading, empty, or failed, and retries', async () => {
    const { rerender } = render(<FeedbackDashboard feedback={{ status: 'loading' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading feedback…');

    const empty = { ...feedbackDashboardFixture, total: 0 };
    rerender(<FeedbackDashboard feedback={ready(empty)} />);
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
