import { render, screen, within } from '@testing-library/react';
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
    { club: null, selectedId: null, expandedClubs: [], ...ui },
    FIXTURE_NOW,
    'UTC',
  ),
  status: 'ready',
  now: FIXTURE_NOW,
  setClub: vi.fn(),
  selectThread: vi.fn(),
  toggleExpanded: vi.fn(),
  retry: vi.fn(),
  ...overrides,
});

describe('ThreadList', () => {
  it('lists threads grouped by followed club, three at a time', () => {
    render(<ThreadList tracker={makeTracker()} onFollowClick={vi.fn()} />);
    expect(screen.getByText('10 tracked')).toBeInTheDocument();
    const liverpool = screen.getByRole('region', { name: 'Liverpool rumours' });
    expect(within(liverpool).getAllByRole('listitem')).toHaveLength(3);
    expect(within(liverpool).getByRole('button', { name: 'Show 2 more' })).toHaveAttribute(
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

  it('expands and collapses a club', async () => {
    const tracker = makeTracker({ expandedClubs: ['Liverpool'] });
    render(<ThreadList tracker={tracker} onFollowClick={vi.fn()} />);
    const liverpool = screen.getByRole('region', { name: 'Liverpool rumours' });
    expect(within(liverpool).getAllByRole('listitem')).toHaveLength(5);
    await userEvent.click(within(liverpool).getByRole('button', { name: 'Show less' }));
    expect(tracker.toggleExpanded).toHaveBeenCalledWith('Liverpool');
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
    const tracker = makeTracker({}, { groups: [], club: 'Liverpool', trackedCount: 0 });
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
