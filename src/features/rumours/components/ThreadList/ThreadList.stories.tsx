import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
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
    { club: null, selectedId: 'rt-winger', expandedClubs: [], ...ui },
    FIXTURE_NOW,
  ),
  status: 'ready',
  now: FIXTURE_NOW,
  setClub: fn(),
  selectThread: fn(),
  toggleExpanded: fn(),
  retry: fn(),
  ...overrides,
});

const meta = {
  title: 'Rumours/ThreadList',
  component: ThreadList,
  parameters: { layout: 'fullscreen' },
  args: { tracker: makeTracker(), onFollowClick: fn() },
} satisfies Meta<typeof ThreadList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Expanded: Story = {
  args: { tracker: makeTracker({ expandedClubs: ['Liverpool', 'Real Madrid'] }) },
};

export const OneClub: Story = { args: { tracker: makeTracker({ club: 'Real Madrid' }) } };

export const Loading: Story = { args: { tracker: makeTracker({}, { status: 'loading' }) } };

export const Empty: Story = {
  args: { tracker: makeTracker({}, { groups: [], club: 'Chelsea', trackedCount: 0 }) },
};

export const ErrorState: Story = { args: { tracker: makeTracker({}, { status: 'error' }) } };
