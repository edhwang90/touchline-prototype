import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures } from '@/features/following';
import { type RumorTrackerState, type TrackerUi, buildTracker } from '../../hooks/useRumorTracker';
import { FIXTURE_NOW, rumorThreadFixtures } from '../../mocks/fixtures';
import { ThreadList } from './ThreadList';

const makeTracker = (
  ui: Partial<TrackerUi> = {},
  overrides: Partial<RumorTrackerState> = {},
): RumorTrackerState => ({
  ...buildTracker(
    rumorThreadFixtures,
    followTargetFixtures,
    { club: null, selectedId: 'rt-winger', showAll: false, ...ui },
    FIXTURE_NOW,
  ),
  status: 'ready',
  now: FIXTURE_NOW,
  setClub: fn(),
  selectThread: fn(),
  toggleShowAll: fn(),
  retry: fn(),
  ...overrides,
});

const meta = {
  title: 'Rumors/ThreadList',
  component: ThreadList,
  parameters: { layout: 'fullscreen' },
  args: { tracker: makeTracker(), onFollowClick: fn() },
} satisfies Meta<typeof ThreadList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Expanded: Story = {
  args: { tracker: makeTracker({ showAll: true }) },
};

export const OneClub: Story = { args: { tracker: makeTracker({ club: 'Real Madrid' }) } };

export const Loading: Story = { args: { tracker: makeTracker({}, { status: 'loading' }) } };

export const Empty: Story = {
  args: { tracker: makeTracker({}, { threads: [], club: 'Chelsea', trackedCount: 0 }) },
};

export const ErrorState: Story = { args: { tracker: makeTracker({}, { status: 'error' }) } };
