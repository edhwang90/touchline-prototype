import type { Meta, StoryObj } from '@storybook/react-vite';
import { useFeedFiltersStore } from '@/store';
import { FeedFilters } from './FeedFilters';

const meta = {
  title: 'Feed/FeedFilters',
  component: FeedFilters,
} satisfies Meta<typeof FeedFilters>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllSelected: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ type: 'all' });
  },
};

export const RumoursSelected: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ type: 'rumour' });
  },
};
