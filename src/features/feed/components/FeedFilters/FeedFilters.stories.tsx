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
    useFeedFiltersStore.setState({ type: 'all', sort: 'newest', advancedOpen: false });
  },
};

export const RumorsSelected: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ type: 'rumor', sort: 'newest', advancedOpen: false });
  },
};

export const OldestFirst: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ type: 'all', sort: 'oldest', advancedOpen: false });
  },
};

/** The Advanced filters button while its panel is open. */
export const AdvancedOpen: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ type: 'all', sort: 'newest', advancedOpen: true });
  },
};
