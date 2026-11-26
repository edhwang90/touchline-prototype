import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FIXTURE_NOW, threadFixture } from '../../mocks/fixtures';
import { summarizeThread } from '../../hooks/useRumourTracker';
import { ThreadCard } from './ThreadCard';

const renderCard = (id: string, isSelected = false) => {
  const onSelect = vi.fn();
  render(
    <ThreadCard
      summary={summarizeThread(threadFixture(id), FIXTURE_NOW, 'UTC')}
      now={FIXTURE_NOW}
      isSelected={isSelected}
      onSelect={onSelect}
    />,
  );
  return onSelect;
};

describe('ThreadCard', () => {
  it('shows the move, stage, title, confidence and report count', () => {
    renderCard('rt-cb');
    expect(screen.getByText('Inbound · January window')).toBeInTheDocument();
    expect(screen.getByText('Interest')).toBeInTheDocument();
    expect(screen.getByText('Bundesliga centre-back')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Confidence 2.0 out of 5' })).toBeInTheDocument();
    expect(screen.getByText(/3 reports ·/)).toBeInTheDocument();
  });

  it('flags reports that came in today', () => {
    renderCard('rt-winger');
    expect(screen.getByText('1 new')).toBeInTheDocument();
  });

  it('has no new flag when nothing came in today', () => {
    renderCard('rt-cb');
    expect(screen.queryByText(/new$/)).not.toBeInTheDocument();
  });

  it('marks the selected thread', () => {
    renderCard('rt-winger', true);
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'true');
  });

  it('selects the thread on click', async () => {
    const onSelect = renderCard('rt-winger');
    await userEvent.click(screen.getByRole('button', { name: /Young winger from the Eredivisie/ }));
    expect(onSelect).toHaveBeenCalledOnce();
  });
});
