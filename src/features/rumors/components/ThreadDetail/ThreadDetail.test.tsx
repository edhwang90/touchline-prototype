import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { summarizeThread } from '../../hooks/useRumorTracker';
import { FIXTURE_NOW, threadFixture } from '../../mocks/fixtures';
import { ThreadDetail } from './ThreadDetail';

const renderDetail = (id: string) =>
  renderWithProviders(
    <ThreadDetail
      summary={summarizeThread(threadFixture(id), FIXTURE_NOW, 'UTC')}
      now={FIXTURE_NOW}
    />,
  );

describe('ThreadDetail', () => {
  it('names the move and why it is tracked', () => {
    renderDetail('rt-winger');
    expect(
      screen.getByRole('heading', { name: 'Young winger from the Eredivisie' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Liverpool · Inbound · January window')).toBeInTheDocument();
    expect(screen.getByText('Tracked because you follow Liverpool')).toBeInTheDocument();
  });

  it('marks the current deal stage', () => {
    renderDetail('rt-winger');
    const stages = within(screen.getByRole('region', { name: 'Deal stage' })).getAllByRole(
      'listitem',
    );
    expect(stages.map((s) => s.textContent)).toEqual([
      'Rumor',
      'Interest',
      'Talks',
      'Fee agreed',
      'Signed',
    ]);
    expect(stages[2]).toHaveAttribute('aria-current', 'step');
  });

  it('shows confidence, reports per week and who reported it first', () => {
    renderDetail('rt-winger');
    expect(screen.getByRole('img', { name: 'Confidence 2.4 out of 5' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Reports per week, oldest to newest: 0, 1, 1, 3' }),
    ).toBeInTheDocument();
    const first = screen.getByRole('region', { name: 'First reported' });
    expect(within(first).getByText('Transfer blog')).toBeInTheDocument();
    expect(
      within(first).getByRole('img', { name: 'Source reliability: 2 out of 5 stars' }),
    ).toBeInTheDocument();
  });

  it('lists every report newest first, with stance and stage moves', () => {
    renderDetail('rt-winger');
    const timeline = screen.getByRole('region', { name: 'How it developed · newest first' });
    const reports = within(timeline).getAllByRole('listitem');
    expect(reports).toHaveLength(5);
    expect(reports[0]).toHaveTextContent('Scouts reportedly watched the winger again');
    expect(reports[1]).toHaveTextContent('New detail');
    expect(reports[1]).toHaveTextContent('Moved to Talks');
    expect(reports[2]).toHaveTextContent('Denies');
  });

  it('opens each report’s article in a new tab from its claim, and says so', () => {
    renderDetail('rt-winger');
    const timeline = screen.getByRole('region', { name: 'How it developed · newest first' });
    expect(within(timeline).getAllByRole('link')).toHaveLength(5);
    const link = within(timeline).getByRole('link', {
      name: 'Selling club says no approach has been made. (opens in a new tab)',
    });
    expect(link).toHaveAttribute('href', 'https://aggregator.example/rr-winger-3');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows full confidence once the deal is confirmed', () => {
    renderDetail('rt-midfielder');
    expect(screen.getByRole('img', { name: 'Confidence 5.0 out of 5' })).toBeInTheDocument();
    expect(
      screen.getByText('Fee agreed', { selector: '.thread-detail-stance' }),
    ).toBeInTheDocument();
  });

  it('renders an empty panel when nothing is selected', () => {
    renderWithProviders(<ThreadDetail summary={null} now={FIXTURE_NOW} />);
    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });
});
