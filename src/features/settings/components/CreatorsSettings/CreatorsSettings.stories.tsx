import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import { buildCreators, type CreatorsState } from '../../hooks/useCreators';
import { paginate } from '../../hooks/usePager';
import { creatorFixtures } from '../../mocks/fixtures';
import { PLATFORM } from '../../schemas/creator.schema';
import { CreatorsSettings } from './CreatorsSettings';

const { followed, suggestions } = buildCreators(creatorFixtures);
const tagsFor = (names: string[]) =>
  names.map((name) => {
    const target = followTargetFixtures.find((t) => t.name === name);
    return { name, crest: target ? toCrest(target) : null };
  });

const makeCreators = (
  overrides: Partial<CreatorsState> = {},
  addFeed: Partial<CreatorsState['addFeed']> = {},
): CreatorsState => ({
  status: 'ready',
  retry: fn(),
  followedCount: followed.length,
  pagination: paginate(followed.length, 0),
  setPage: fn(),
  followed: followed.map((c) => ({
    ...c,
    kindLabel: PLATFORM[c.platform].label,
    detail: c.feedUrl ?? c.handle ?? '',
    activity: c.enabled ? '' : 'Paused',
    tags: tagsFor(c.covers),
  })),
  suggestions,
  follow: fn(),
  setEnabled: fn(),
  setRating: fn(),
  remove: fn(),
  addFeed: {
    url: '',
    setUrl: fn(),
    name: '',
    setName: fn(),
    rating: 0,
    setRating: fn(),
    submit: fn(),
    isChecking: false,
    status: '',
    error: null,
    ratingError: null,
    ...addFeed,
  },
  ...overrides,
});

const discovery = { query: '', submitted: null, platform: 'all', club: null } as const;
const search: CreatorSearchState = {
  ...discovery,
  ...searchCreators([], followTargetFixtures, discovery),
  results: [],
  pagination: paginate(0, 0),
  setPage: fn(),
  isOpen: false,
  open: fn(),
  close: fn(),
  status: 'idle',
  failed: [],
  retry: fn(),
  setQuery: fn(),
  run: fn(),
  clear: fn(),
  setPlatform: fn(),
  setClub: fn(),
  setFollowed: fn(),
};

const APPLE_LINK = 'https://podcasts.apple.com/gb/podcast/1905-the-chelsea-fc-podcast/id1750784179';

const meta = {
  title: 'Settings/CreatorsSettings',
  component: CreatorsSettings,
  args: { creators: makeCreators(), search },
} satisfies Meta<typeof CreatorsSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each followed creator like a news source: switch, platform, clubs, feed, stars and remove. */
export const Default: Story = {};

export const Loading: Story = { args: { creators: makeCreators({ status: 'loading' }) } };

export const Empty: Story = {
  args: { creators: makeCreators({ followed: [], followedCount: 0, pagination: paginate(0, 0) }) },
};

export const ErrorState: Story = { args: { creators: makeCreators({ status: 'error' }) } };

/** Add feed while the pasted link is checked. */
export const Checking: Story = {
  args: {
    creators: makeCreators(
      {},
      { url: APPLE_LINK, rating: 4, isChecking: true, status: 'Checking…' },
    ),
  },
};

/** Add feed without stars picked. */
export const NeedsStars: Story = {
  args: {
    creators: makeCreators(
      {},
      { url: APPLE_LINK, ratingError: 'Pick a star rating for the creator.' },
    ),
  },
};

/** Add feed with a link that leads nowhere usable. */
export const LinkRefused: Story = {
  args: {
    creators: makeCreators(
      {},
      {
        url: 'https://podcasts.apple.com/gb/podcast/gone/id999',
        rating: 3,
        error: 'Couldn’t find an active soccer podcast at that Apple Podcasts link.',
      },
    ),
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
