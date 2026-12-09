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

// The mock follows, plus Bayern, whose live match isn't pinned and is in a league not followed.
const withBayern = buildLivePanel(
  matchFixtures,
  followTargetFixtures.map((t) =>
    t.id === 'ft-bayern' ? { ...t, followedAt: '2026-11-02T10:00:00Z' } : t,
  ),
  FIXTURE_NOW,
);

describe('LivePanel', () => {
  it('shows pinned cards, then your other clubs’ matches by league', () => {
    renderWithProviders(<LivePanel panel={panel({ data: withBayern })} />);
    expect(screen.getByRole('heading', { name: 'Pinned · 2' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    const league = screen.getByRole('region', { name: 'Bundesliga' });
    expect(within(league).getByText('· 1 more live')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Premier League' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Followed Clubs' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('pins from a league row', async () => {
    const p = panel({ data: withBayern });
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pin Bayern v Dortmund' }));
    expect(p.togglePin).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-bay-bvb' }));
  });

  it('switches to All matches', async () => {
    const p = panel();
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('tab', { name: 'All matches' }));
    expect(p.setTab).toHaveBeenCalledWith('all');
  });

  it('lists only followed clubs’ and leagues’ matches on All matches, and follows a league', async () => {
    const p = panel({ tab: 'all', data: withBayern });
    renderWithProviders(<LivePanel panel={p} />);
    expect(
      within(screen.getByRole('region', { name: 'Premier League' })).getByText('Following'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Serie A' })).not.toBeInTheDocument();
    // Liverpool's and Real Madrid's pinned matches are cards; Bayern's is a row.
    expect(screen.getAllByRole('img', { name: 'A club you follow' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Follow Bundesliga' }));
    expect(p.followLeague).toHaveBeenCalledWith('ft-bundesliga');
  });

  it('pins and unpins from All matches', async () => {
    const p = panel({ tab: 'all' });
    renderWithProviders(<LivePanel panel={p} />);
    expect(screen.getByRole('link', { name: /^Aston Villa.*Man City.*new tab/ })).toHaveAttribute(
      'href',
      'https://www.google.com/search?q=Aston+Villa+vs+Man+City',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pin Aston Villa v Man City' }));
    expect(p.togglePin).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-avl-mci' }));
    await userEvent.click(screen.getByRole('button', { name: 'Unpin Liverpool v Chelsea' }));
    expect(p.togglePin).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-liv-che' }));
  });

  it('says so on All matches when no match is on', () => {
    renderWithProviders(
      <LivePanel
        panel={panel({
          tab: 'all',
          data: { ...livePanelFixture, allGroups: [], pinned: { following: [], all: [] } },
        })}
      />,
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
    // A fixture's search names its date, as "13 Dec".
    for (const link of within(next).getAllByRole('link', { name: / v .*new tab/ })) {
      expect(link).toHaveAttribute(
        'href',
        expect.stringMatching(
          /^https:\/\/www\.google\.com\/search\?q=.+\+vs\+.+\+\d{1,2}\+[A-Z][a-z]{2}$/,
        ),
      );
      expect(link).toHaveAttribute('target', '_blank');
    }
    expect(within(next).getAllByRole('link')).toHaveLength(2);
    const results = screen.getByRole('region', { name: 'Results' });
    const result = within(results).getByRole('link', { name: /^Brentford v Liverpool.*new tab/ });
    // The followed club is bold.
    expect(within(result).getByText('Liverpool')).toHaveClass('live-panel-followed');
    expect(within(result).getByText('Brentford')).not.toHaveClass('live-panel-followed');
    // A result's search names its score.
    expect(result).toHaveAttribute(
      'href',
      expect.stringMatching(/\?q=Brentford\+vs\+Liverpool\+\d+-\d+$/),
    );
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
    expect(within(results).getByRole('link', { name: /^Sevilla v Valencia/ })).toBeInTheDocument();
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

  it('dismisses the alert from either button', async () => {
    const p = panel({ data: goalPanelFixture, tab: 'all' });
    renderWithProviders(<LivePanel panel={p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss update' }));
    expect(p.dismissUpdate).toHaveBeenCalledTimes(2);
  });

  it('only announces score changes in matches you don’t follow', () => {
    const base = goalPanelFixture.update;
    if (!base) throw new Error('fixture has no update');
    const data = {
      ...goalPanelFixture,
      update: { ...base, alert: { following: false, all: false } },
    };
    renderWithProviders(<LivePanel panel={panel({ data })} />);
    expect(screen.queryByText('Goal')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Liverpool 2–1 Chelsea. Liverpool take the lead.',
    );
  });

  it('shows a match pinned on All matches there, with its GOAL alert, and not on Followed Clubs', () => {
    const data = buildLivePanel(
      matchFixtures.map((m) =>
        m.id === 'm-avl-mci' ? { ...m, pinned: true, home: { ...m.home, score: 1 } } : m,
      ),
      followTargetFixtures,
      FIXTURE_NOW,
      { matchId: 'm-avl-mci', before: { home: 0, away: 0 }, receivedAt: FIXTURE_NOW.toISOString() },
    );
    const { unmount } = renderWithProviders(<LivePanel panel={panel({ tab: 'all', data })} />);
    expect(screen.getByRole('heading', { name: 'Pinned · 3' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Aston Villa v Man City' })).toHaveClass(
      'live-match-card-updated',
    );
    expect(screen.getByRole('link', { name: 'View match (opens in a new tab)' })).toHaveAttribute(
      'href',
      'https://www.google.com/search?q=Aston+Villa+vs+Man+City',
    );
    unmount();

    renderWithProviders(<LivePanel panel={panel({ tab: 'following', data })} />);
    expect(screen.getByRole('heading', { name: 'Pinned · 2' })).toBeInTheDocument();
    expect(
      screen.queryByRole('article', { name: 'Aston Villa v Man City' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View match/ })).not.toBeInTheDocument();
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
