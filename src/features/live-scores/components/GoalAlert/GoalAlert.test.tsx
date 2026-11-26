import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FIXTURE_NOW, goalPanelFixture } from '../../mocks/fixtures';
import { GoalAlert } from './GoalAlert';

const update = goalPanelFixture.update;
if (!update) throw new Error('fixture has no update');

describe('GoalAlert', () => {
  it('shows the minute, the new score with the scorer marked, and what it means', () => {
    render(<GoalAlert update={update} now={FIXTURE_NOW} onView={vi.fn()} onDismiss={vi.fn()} />);
    expect(screen.getByText('61′ · just now')).toBeInTheDocument();
    expect(screen.getByText('2')).toHaveClass('goal-alert-scored');
    expect(screen.getByText('1')).not.toHaveClass('goal-alert-scored');
    expect(
      screen.getByText('Premier League · Anfield · Liverpool take the lead'),
    ).toBeInTheDocument();
  });

  it('links View match to the match in the panel', async () => {
    const onView = vi.fn();
    render(<GoalAlert update={update} now={FIXTURE_NOW} onView={onView} onDismiss={vi.fn()} />);
    const link = screen.getByRole('link', { name: 'View match' });
    expect(link).toHaveAttribute('href', '#match-m-liv-che');
    await userEvent.click(link);
    expect(onView).toHaveBeenCalledOnce();
  });

  it('dismisses from either button', async () => {
    const onDismiss = vi.fn();
    render(<GoalAlert update={update} now={FIXTURE_NOW} onView={vi.fn()} onDismiss={onDismiss} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss update' }));
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});
