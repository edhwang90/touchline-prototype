import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { storyFixtures } from '../../mocks/fixtures';
import { FeedList } from './FeedList';

const meta = {
  title: 'Feed/FeedList',
  component: FeedList,
  args: {
    feed: {
      stories: storyFixtures.slice(0, 10),
      total: storyFixtures.length,
      scope: null,
      allHidden: false,
      filtered: false,
      status: 'ready',
      hasMore: true,
      nextCount: 8,
      isLoadingMore: false,
      freshFrom: null,
      loadMore: fn(),
      retry: fn(),
    },
  },
} satisfies Meta<typeof FeedList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllLoaded: Story = {
  args: { feed: { ...meta.args.feed, stories: storyFixtures, hasMore: false } },
};

/** Right after Load more: the stories it added light up, then fade back. */
export const JustLoadedMore: Story = {
  args: {
    feed: { ...meta.args.feed, stories: storyFixtures.slice(0, 18), freshFrom: 10 },
  },
};

export const LoadingMore: Story = {
  args: { feed: { ...meta.args.feed, isLoadingMore: true } },
};

export const Loading: Story = {
  args: { feed: { ...meta.args.feed, status: 'loading', stories: [] } },
};

export const Empty: Story = {
  args: { feed: { ...meta.args.feed, stories: [], total: 0, hasMore: false } },
};

export const EmptyForClub: Story = {
  args: { feed: { ...meta.args.feed, scope: 'Liverpool', stories: [], total: 0, hasMore: false } },
};

/** A type, search or date range matches nothing. */
export const NoFilterMatches: Story = {
  args: {
    feed: { ...meta.args.feed, filtered: true, stories: [], total: 0, hasMore: false },
  },
};

/** The rail hides every club and league the user follows. */
export const AllHidden: Story = {
  args: { feed: { ...meta.args.feed, allHidden: true, stories: [], total: 0, hasMore: false } },
};

export const ErrorState: Story = {
  args: { feed: { ...meta.args.feed, status: 'error', stories: [] } },
};
