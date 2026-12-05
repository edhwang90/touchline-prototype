import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FIXTURE_NOW, goalPanelFixture } from '../../mocks/fixtures';
import { GoalAlert } from './GoalAlert';

const update = goalPanelFixture.update;
if (!update) throw new Error('fixture has no update');

const meta = {
  title: 'Live scores/GoalAlert',
  component: GoalAlert,
  decorators: [
    (Story) => (
      <div className="storybook-narrow">
        <Story />
      </div>
    ),
  ],
  args: { update, now: FIXTURE_NOW, onView: fn(), onDismiss: fn() },
} satisfies Meta<typeof GoalAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const JustNow: Story = {};

export const MinutesAgo: Story = {
  args: { now: new Date(FIXTURE_NOW.getTime() + 4 * 60_000) },
};

export const AwayGoal: Story = {
  args: {
    update: {
      ...update,
      scorer: 'away',
      summary: 'Chelsea pull one back',
      match: {
        ...update.match,
        home: { ...update.match.home, score: 2 },
        away: { ...update.match.away, score: 1 },
      },
    },
  },
};
