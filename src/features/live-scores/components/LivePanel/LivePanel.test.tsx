import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { renderWithProviders } from '@/test/renderWithProviders';
import { buildLivePanel, type LivePanelState } from '../../hooks/useLivePanel';
import {
  FIXTURE_NOW,
  goalPanelFixture,
  livePanelFixture,
  matchFixtures,
} from '../../mocks/fixtures';
import { LivePanel } from './LivePanel';

const panel = (overrides: Partial<LivePanelState> = {}): LivePanelState => ({
  status: 'ready',
  retry: vi.fn(),
  dismissUpdate: vi.fn(),
  today: FIXTURE_NOW.toISOString(),
  data: livePanelFixture,
  tab: 'following',
  setTab: vi.fn(),
  expanded: { nextUp: false, results: false },
  toggleExpanded: vi.fn(),
  togglePin: vi.fn(),
  followLeague: vi.fn(),
  ...overrides,
});

describe('LivePanel', () => {
  it('shows pinned cards, then the other matches you follow by league', () => {
    renderWithProviders(<LivePanel panel={panel()} />);
    expect(screen.getByRole('heading', { name: 'Pinned · 2' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    const league = screen.getByRole('region', { name: 'Premier League' });
    expect(within(league).getByText('· 2 more live')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Followed Clubs' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('pins from a league row', async () => {
    const p = panel();
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pin Aston Villa v Man City' }));
    expect(p.togglePin).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-avl-mci' }));
  });

  it('switches to All matches', async () => {
    const p = panel();
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('tab', { name: 'All matches' }));
    expect(p.setTab).toHaveBeenCalledWith('all');
  });

  it('lists only followed clubs’ and leagues’ matches on All matches, and follows a league', async () => {
    const targets = followTargetFixtures.map((t) =>
      t.id === 'ft-bayern' ? { ...t, followedAt: '2026-11-02T10:00:00Z' } : t,
    );
    const p = panel({ tab: 'all', data: buildLivePanel(matchFixtures, targets, FIXTURE_NOW) });
    renderWithProviders(<LivePanel panel={p} />);
    expect(
      within(screen.getByRole('region', { name: 'Premier League' })).getByText('Following'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Serie A' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'A club you follow' })).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'Follow Bundesliga' }));
    expect(p.followLeague).toHaveBeenCalledWith('ft-bundesliga');
  });

  it('says so on All matches when no match is on', () => {
    renderWithProviders(
      <LivePanel panel={panel({ tab: 'all', data: { ...livePanelFixture, allGroups: [] } })} />,
    );
    expect(screen.getByText('No matches are on right now.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Next up' })).toBeInTheDocument();
  });

  it('shows Next up and Results', () => {
    renderWithProviders(<LivePanel panel={panel()} />);
    const next = screen.getByRole('region', { name: 'Next up' });
    expect(within(next).getAllByRole('listitem')).toHaveLength(2);
    expect(within(next).getAllByText(/, kick-off \d\d:\d\d, /)).toHaveLength(2);
    expect(within(next).getByText('in 3 days')).toBeInTheDocument();
    const results = screen.getByRole('region', { name: 'Results' });
    expect(within(results).getByText('Brentford v Liverpool')).toBeInTheDocument();
    expect(within(results).getAllByTitle('Win')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /^Show/ })).not.toBeInTheDocument();
  });

  it('shows three of each list on All matches, then the rest with Show more', async () => {
    const p = panel({ tab: 'all' });
    const { rerender } = renderWithProviders(<LivePanel panel={p} />);
    const next = screen.getByRole('region', { name: 'Next up' });
    expect(within(next).getAllByRole('listitem')).toHaveLength(3);
    expect(within(next).getByText('Arsenal')).toBeInTheDocument();
    await userEvent.click(within(next).getByRole('button', { name: 'Show 1 more' }));
    expect(p.toggleExpanded).toHaveBeenCalledWith('nextUp');

    rerender(<LivePanel panel={{ ...p, expanded: { nextUp: true, results: false } }} />);
    expect(within(next).getAllByRole('listitem')).toHaveLength(4);
    expect(within(next).getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const results = screen.getByRole('region', { name: 'Results' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(3);
    expect(within(results).getByText('Sevilla v Valencia')).toBeInTheDocument();
  });

  it('shows a GOAL alert in a polite live region and highlights the updated card', () => {
    renderWithProviders(<LivePanel panel={panel({ data: goalPanelFixture })} />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(within(region).getByText('Goal')).toBeInTheDocument();
    expect(
      within(region).getByText('Premier League · Anfield · Liverpool take the lead'),
    ).toBeInTheDocument();
    const card = screen.getByRole('article', { name: 'Liverpool v Chelsea' });
    expect(card).toHaveClass('live-match-card-updated');
  });

  it('dismisses the alert, and View match switches to Following first', async () => {
    const p = panel({ data: goalPanelFixture, tab: 'all' });
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('link', { name: 'View match' }));
    expect(p.setTab).toHaveBeenCalledWith('following');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss update' }));
    expect(p.dismissUpdate).toHaveBeenCalledTimes(2);
  });

  it('only announces score changes in matches you don’t follow', () => {
    const base = goalPanelFixture.update;
    if (!base) throw new Error('fixture has no update');
    const data = { ...goalPanelFixture, update: { ...base, alert: false } };
    renderWithProviders(<LivePanel panel={panel({ data })} />);
    expect(screen.queryByText('Goal')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Liverpool 2–1 Chelsea. Liverpool take the lead.',
    );
  });

  it('shows loading, and a retry on error', async () => {
    const { unmount } = renderWithProviders(<LivePanel panel={panel({ status: 'loading' })} />);
    expect(screen.getByText('Loading matches…')).toBeInTheDocument();
    unmount();

    const p = panel({ status: 'error' });
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(p.retry).toHaveBeenCalledOnce();
  });
});
