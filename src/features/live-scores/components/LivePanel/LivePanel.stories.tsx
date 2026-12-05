import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures } from '@/features/following';
import { buildLivePanel } from '../../hooks/useLivePanel';
import {
  FIXTURE_NOW,
  goalPanelFixture,
  livePanelFixture,
  matchFixtures,
} from '../../mocks/fixtures';
import { LivePanel } from './LivePanel';

const meta = {
  title: 'Live scores/LivePanel',
  component: LivePanel,
  parameters: { layout: 'fullscreen' },
  args: {
    panel: {
      status: 'ready',
      retry: fn(),
      dismissUpdate: fn(),
      today: FIXTURE_NOW.toISOString(),
      data: livePanelFixture,
      tab: 'following',
      setTab: fn(),
      expanded: { nextUp: false, results: false },
      toggleExpanded: fn(),
      togglePin: fn(),
      followLeague: fn(),
    },
  },
} satisfies Meta<typeof LivePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Following: Story = {};

export const GoalUpdate: Story = {
  args: { panel: { ...meta.args.panel, data: goalPanelFixture } },
};

export const AllMatches: Story = { args: { panel: { ...meta.args.panel, tab: 'all' } } };

export const AllMatchesShowMore: Story = {
  args: {
    panel: { ...meta.args.panel, tab: 'all', expanded: { nextUp: true, results: true } },
  },
};

export const NothingPinned: Story = {
  args: {
    panel: {
      ...meta.args.panel,
      data: buildLivePanel(
        matchFixtures.map((m) => ({ ...m, pinned: false })),
        followTargetFixtures,
        FIXTURE_NOW,
      ),
    },
  },
};

export const Empty: Story = {
  args: {
    panel: {
      ...meta.args.panel,
      data: {
        ...livePanelFixture,
        pinned: { following: [], all: [] },
        followingGroups: [],
        followingCount: 0,
        nextUp: { following: [], all: [] },
        results: { following: [], all: [] },
      },
    },
  },
};

export const AllMatchesEmpty: Story = {
  args: {
    panel: {
      ...meta.args.panel,
      tab: 'all',
      data: { ...livePanelFixture, allGroups: [], pinned: { following: [], all: [] } },
    },
  },
};

export const Loading: Story = { args: { panel: { ...meta.args.panel, status: 'loading' } } };

export const ErrorState: Story = { args: { panel: { ...meta.args.panel, status: 'error' } } };
