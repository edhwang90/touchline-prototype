import type { Meta, StoryObj } from '@storybook/react-vite';
import { fixtureOfType } from '../../mocks/fixtures';
import { StoryRow } from './StoryRow';

const meta = {
  title: 'Feed/StoryRow',
  component: StoryRow,
  decorators: [
    (Story) => (
      <ol className="storybook-list">
        <Story />
      </ol>
    ),
  ],
  args: { story: fixtureOfType('news') },
} satisfies Meta<typeof StoryRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const News: Story = {};

export const Transfer: Story = {
  args: { story: fixtureOfType('transfer') },
};

export const Rumor: Story = {
  args: { story: fixtureOfType('rumor') },
};

/** A rumor no thread has yet: "Rumor thread initiating" in place of Track rumor. */
export const RumorThreadInitiating: Story = {
  args: { story: { ...fixtureOfType('rumor'), url: 'https://example.com/untracked' } },
};

export const LongHeadline: Story = {
  args: {
    story: {
      ...fixtureOfType('news'),
      headline:
        'Manager explains why two academy players were left out of the squad for the trip to Sevilla, and what it means for January',
    },
  },
};
