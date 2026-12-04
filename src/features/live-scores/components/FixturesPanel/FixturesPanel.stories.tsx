import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures } from '@/features/following';
import { buildFixtures } from '../../hooks/useFixtures';
import { FIXTURE_NOW, fixturesFixture, matchFixtures } from '../../mocks/fixtures';
import { FixturesPanel } from './FixturesPanel';

const meta = {
  title: 'Live scores/FixturesPanel',
  component: FixturesPanel,
  parameters: { layout: 'fullscreen' },
  args: {
    fixtures: {
      status: 'ready',
      retry: fn(),
      today: FIXTURE_NOW.toISOString(),
      timeZone: 'UTC',
      data: fixturesFixture,
      setScope: fn(),
      expanded: { upcoming: false, results: false },
      toggleExpanded: fn(),
    },
  },
} satisfies Meta<typeof FixturesPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Everything: Story = {};

export const Following: Story = {
  args: {
    fixtures: {
      ...meta.args.fixtures,
      data: buildFixtures(matchFixtures, followTargetFixtures, [], 'following', FIXTURE_NOW, 'UTC'),
    },
  },
};

/** One club in the rail: its next match and last result, with no scope to pick. */
export const OneClub: Story = {
  args: {
    fixtures: {
      ...meta.args.fixtures,
      data: buildFixtures(
        matchFixtures,
        followTargetFixtures,
        ['Real Madrid', 'Premier League', 'La Liga', 'Champions League'],
        'everything',
        FIXTURE_NOW,
        'UTC',
      ),
    },
  },
};

export const ShowingMore: Story = {
  args: {
    fixtures: { ...meta.args.fixtures, expanded: { upcoming: true, results: true } },
  },
};

export const Empty: Story = {
  args: {
    fixtures: {
      ...meta.args.fixtures,
      data: { ...fixturesFixture, caption: null, upcoming: [], results: [] },
    },
  },
};

export const Loading: Story = {
  args: { fixtures: { ...meta.args.fixtures, status: 'loading' } },
};

export const ErrorState: Story = {
  args: { fixtures: { ...meta.args.fixtures, status: 'error' } },
};

export const Dark: Story = {
  globals: { theme: 'dark' },
};
