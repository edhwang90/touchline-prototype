import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { summarizeThread } from '../../hooks/useRumourTracker';
import { FIXTURE_NOW, threadFixture } from '../../mocks/fixtures';
import { ThreadCard } from './ThreadCard';

const summary = (id: string) => summarizeThread(threadFixture(id), FIXTURE_NOW);

const meta = {
  title: 'Rumours/ThreadCard',
  component: ThreadCard,
  args: {
    summary: summary('rt-cb'),
    now: FIXTURE_NOW,
    isSelected: false,
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <div className="storybook-narrow">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ThreadCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { summary: summary('rt-winger'), isSelected: true } };

export const WithNewReport: Story = { args: { summary: summary('rt-winger') } };

export const FeeAgreed: Story = { args: { summary: summary('rt-midfielder') } };

export const LongTitle: Story = { args: { summary: summary('rt-fullback') } };
