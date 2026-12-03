import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import {
  buildCreators,
  creatorSubtitle,
  creatorVia,
  type CreatorsState,
} from '../../hooks/useCreators';
import { paginate } from '../../hooks/usePager';
import { creatorFixtures } from '../../mocks/fixtures';
import { CreatorsSettings } from './CreatorsSettings';

const { followed, suggestions } = buildCreators(creatorFixtures);
const tagsFor = (names: string[]) =>
  names.map((name) => {
    const target = followTargetFixtures.find((t) => t.name === name);
    return { name, crest: target ? toCrest(target) : null };
  });

const makeCreators = (overrides: Partial<CreatorsState> = {}): CreatorsState => ({
  status: 'ready',
  retry: fn(),
  followedCount: followed.length,
  pagination: paginate(followed.length, 0),
  setPage: fn(),
  followed: followed.map((c) => ({
    ...c,
    subtitle: creatorSubtitle(c),
    via: creatorVia(c),
    tags: tagsFor(c.covers),
  })),
  suggestions,
  follow: fn(),
  unfollow: fn(),
  link: '',
  setLink: fn(),
  linkError: null,
  submitLink: fn(),
  canAddByLink: true,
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

const meta = {
  title: 'Settings/CreatorsSettings',
  component: CreatorsSettings,
  args: { creators: makeCreators(), search },
} satisfies Meta<typeof CreatorsSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { creators: makeCreators({ status: 'loading' }) } };

export const Empty: Story = {
  args: { creators: makeCreators({ followed: [], followedCount: 0, pagination: paginate(0, 0) }) },
};

export const ErrorState: Story = { args: { creators: makeCreators({ status: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };
