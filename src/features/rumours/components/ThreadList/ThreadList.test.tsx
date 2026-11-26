import { screen, within } from '@testing-library/react';
import { renderWithProviders as render } from '@/test/renderWithProviders';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import {
  type RumourTrackerState,
  type TrackerUi,
  buildTracker,
} from '../../hooks/useRumourTracker';
import { FIXTURE_NOW, rumourThreadFixtures } from '../../mocks/fixtures';
import { ThreadList } from './ThreadList';

const makeTracker = (
  ui: Partial<TrackerUi> = {},
  overrides: Partial<RumourTrackerState> = {},
): RumourTrackerState => ({
  ...buildTracker(
    rumourThreadFixtures,
    followTargetFixtures,
    { club: null, selectedId: null, showAll: false, ...ui },
    FIXTURE_NOW,
    'UTC',
  ),
  status: 'ready',
  now: FIXTURE_NOW,
  setClub: vi.fn(),
  selectThread: vi.fn(),
  toggleShowAll: vi.fn(),
  retry: vi.fn(),
  ...overrides,
});

describe('ThreadList', () => {
  it('lists threads from every club together, six at a time, each naming its club', () => {
    render(<ThreadList tracker={makeTracker()} onFollowClick={vi.fn()} />);
    expect(screen.getByText('10 tracked')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Rumours' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    expect(within(list).getAllByText('Liverpool').length).toBeGreaterThan(0);
    expect(within(list).getAllByText('Real Madrid').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Show 4 more' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('filters by club from the chips', async () => {
    const tracker = makeTracker();
    render(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    const chips = screen.getByRole('group', { name: 'Filter by club' });
    expect(within(chips).getByRole('button', { name: 'All followed 10' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(within(chips).getByRole('button', { name: 'Real Madrid 5' }));
    expect(tracker.setClub).toHaveBeenCalledWith('Real Madrid');
  });

  it('shows every thread, then fewer again', async () => {
    const tracker = makeTracker({ showAll: true });
    render(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    await userEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(tracker.toggleShowAll).toHaveBeenCalledOnce();
  });

  it('selects a thread and marks the selected one', async () => {
    const tracker = makeTracker();
    render(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Midfielder ahead of January/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: /Academy goalkeeper loan/ }));
    expect(tracker.selectThread).toHaveBeenCalledWith('rt-keeper');
  });

  it('opens the Follow modal', async () => {
    const onFollowClick = vi.fn();
    render(<ThreadList tracker={makeTracker()} onFollowClick={onFollowClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Follow a club or league' }));
    expect(onFollowClick).toHaveBeenCalledOnce();
  });

  it('says when a club has no rumours yet', () => {
    const tracker = makeTracker({}, { threads: [], club: 'Liverpool', trackedCount: 0 });
    render(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    expect(screen.getByText(/No rumours about Liverpool yet/)).toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <ThreadList tracker={makeTracker({}, { status: 'loading' })} onFollowClick={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading rumours…');

    const tracker = makeTracker({}, { status: 'error' });
    rerender(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    await userEvent.click(
      within(screen.getByRole('alert')).getByRole('button', { name: 'Try again' }),
    );
    expect(tracker.retry).toHaveBeenCalledOnce();
  });
});
