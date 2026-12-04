import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { renderWithProviders } from '@/test/renderWithProviders';
import { buildFixtures, type FixturesState } from '../../hooks/useFixtures';
import { FIXTURE_NOW, fixturesFixture, matchFixtures } from '../../mocks/fixtures';
import { FixturesPanel } from './FixturesPanel';

const state = (overrides: Partial<FixturesState> = {}): FixturesState => ({
  status: 'ready',
  retry: vi.fn(),
  today: FIXTURE_NOW.toISOString(),
  timeZone: 'UTC',
  data: fixturesFixture,
  setScope: vi.fn(),
  expanded: { upcoming: false, results: false },
  toggleExpanded: vi.fn(),
  ...overrides,
});

describe('FixturesPanel', () => {
  it('lists five upcoming matches with their kick-off, then opens the rest', async () => {
    const fixtures = state();
    renderWithProviders(<FixturesPanel fixtures={fixtures} />);
    const upcoming = screen.getByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(5);
    // Liverpool v Chelsea and Aston Villa v Man City kicked off together, and show no score.
    const underway = within(upcoming).getAllByText(
      'Sat 28 Nov, kick-off 16:30, Currently underway',
    );
    expect(underway).toHaveLength(2);
    expect(underway[0]?.closest('li')).toHaveTextContent('Liverpool v Chelsea');
    expect(underway[0]?.closest('li')).not.toHaveTextContent(/\d–\d/);
    expect(within(upcoming).getByText('Tue 1 Dec, kick-off 21:00, in 3 days')).toBeInTheDocument();

    await userEvent.click(within(upcoming).getByRole('button', { name: 'Show 8 more' }));
    expect(fixtures.toggleExpanded).toHaveBeenCalledWith('upcoming');
  });

  it('shows a whole list once it is opened', () => {
    renderWithProviders(
      <FixturesPanel fixtures={state({ expanded: { upcoming: true, results: false } })} />,
    );
    const upcoming = screen.getByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(13);
    expect(within(upcoming).getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('gives each side of a result its score and outcome', () => {
    renderWithProviders(<FixturesPanel fixtures={state()} />);
    const results = screen.getByRole('region', { name: 'Results' });
    expect(within(results).getByLabelText('Barcelona won')).toHaveTextContent('W');
    expect(within(results).getByLabelText('Atlético lost')).toHaveTextContent('L');
    expect(within(results).getByLabelText('Everton drew')).toHaveTextContent('D');
  });

  it('switches between Following and Everything', async () => {
    const fixtures = state();
    renderWithProviders(<FixturesPanel fixtures={fixtures} />);
    expect(screen.getByRole('tab', { name: 'Everything 22' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByText(
        'Every match in the leagues you follow, plus the last and next match for your clubs.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Following 10' }));
    expect(fixtures.setScope).toHaveBeenCalledWith('following');
  });

  it('has no scope to pick when only clubs are in play', () => {
    const data = buildFixtures(
      matchFixtures,
      followTargetFixtures,
      ['Real Madrid', 'Premier League', 'La Liga', 'Champions League'],
      'everything',
      FIXTURE_NOW,
      'UTC',
    );
    renderWithProviders(<FixturesPanel fixtures={state({ data })} />);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByText('Last result and next match for Liverpool.')).toBeInTheDocument();
  });

  it('says only that there are no matches when nothing is followed', () => {
    const data = buildFixtures(matchFixtures, [], [], 'everything', FIXTURE_NOW, 'UTC');
    renderWithProviders(<FixturesPanel fixtures={state({ data })} />);
    expect(screen.getByText('No matches to show.')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Fixtures' })).not.toHaveTextContent(
      /match for|Every|follow/,
    );
    expect(screen.queryByRole('region', { name: 'Upcoming' })).not.toBeInTheDocument();
  });

  it('offers to try again when matches fail to load', async () => {
    const fixtures = state({ status: 'error' });
    renderWithProviders(<FixturesPanel fixtures={fixtures} />);
    await userEvent.click(
      within(screen.getByRole('alert')).getByRole('button', { name: 'Try again' }),
    );
    expect(fixtures.retry).toHaveBeenCalled();
  });
});
