import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import {
  buildNewsSources,
  type NewsSourcesState,
  type SourceRow,
  sourceActivity,
  sourceLabel,
} from '../../hooks/useNewsSources';
import { paginate } from '../../hooks/usePager';
import { newsSourceFixtures } from '../../mocks/fixtures';
import type { CustomFeed } from '../../types/settings.types';
import { NewsSourcesSettings } from './NewsSourcesSettings';

const ownFeed: CustomFeed = {
  id: 'custom:story',
  url: 'https://matchday-wire.example/rss',
  name: 'Matchday Wire',
  rating: 3,
  enabled: true,
  addedAt: '2026-11-28T09:00:00Z',
};
const { listed, suggestions } = buildNewsSources(newsSourceFixtures, [ownFeed]);
const crestFor = (name: string) => {
  const target = followTargetFixtures.find((t) => t.name === name);
  return target ? toCrest(target) : null;
};
const toRow = (s: (typeof listed)[number]): SourceRow =>
  s.origin === 'own'
    ? { ...s, label: s.name, kindLabel: 'Your feed', activity: '', tags: [] }
    : {
        ...s,
        label: sourceLabel(s),
        kindLabel: s.kind,
        activity: sourceActivity(s),
        tags: s.covers.map((name) => ({ name, crest: crestFor(name) })),
      };

const makeSources = (
  overrides: Partial<NewsSourcesState> = {},
  addFeed: Partial<NewsSourcesState['addFeed']> = {},
): NewsSourcesState => ({
  status: 'ready',
  retry: fn(),
  pagination: paginate(listed.length, 0),
  setPage: fn(),
  sources: listed.slice(0, 5).map(toRow),
  suggestions,
  setEnabled: fn(),
  setRating: fn(),
  remove: fn(),
  add: fn(),
  addFeed: {
    url: '',
    setUrl: fn(),
    name: '',
    setName: fn(),
    rating: 3,
    setRating: fn(),
    submit: fn(),
    isChecking: false,
    status: '',
    error: null,
    ...addFeed,
  },
  canAddByUrl: true,
  ...overrides,
});

const meta = {
  title: 'Settings/NewsSourcesSettings',
  component: NewsSourcesSettings,
  args: { sources: makeSources() },
} satisfies Meta<typeof NewsSourcesSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The last page, where the user's own feed sits with its "Your feed" label. */
export const OwnFeed: Story = {
  args: {
    sources: makeSources({
      pagination: paginate(listed.length, 1),
      sources: listed.slice(5).map(toRow),
    }),
  },
};

export const InvalidUrl: Story = {
  args: {
    sources: makeSources(
      {},
      { url: 'not a feed', error: 'Enter a feed URL that starts with http:// or https://.' },
    ),
  },
};

/** read-feed is reading the feed: Add feed is off until it answers. */
export const Checking: Story = {
  args: {
    sources: makeSources(
      {},
      {
        url: 'https://matchday-wire.example/rss',
        name: 'Matchday Wire',
        isChecking: true,
        status: 'Checking…',
      },
    ),
  },
};

export const Saved: Story = {
  args: {
    sources: makeSources(
      {},
      {
        status: 'Saved Matchday Wire. 6 recent stories, 4 about clubs and leagues in the catalog.',
      },
    ),
  },
};

export const SavedWithNoStories: Story = {
  args: {
    sources: makeSources(
      {},
      {
        status: 'Saved Quiet feed, but none of its recent stories name a club in the catalog yet.',
      },
    ),
  },
};

/** The feed couldn't be read, so nothing was saved and the URL stays to be fixed. */
export const Failed: Story = {
  args: {
    sources: makeSources(
      {},
      { url: 'https://broken.example/rss', error: 'The feed answered HTTP 404.' },
    ),
  },
};

export const Loading: Story = { args: { sources: makeSources({ status: 'loading' }) } };

export const Empty: Story = {
  args: { sources: makeSources({ sources: [], pagination: paginate(0, 0) }) },
};

/** A guest picks from the catalog: no Add feed. */
export const Guest: Story = { args: { sources: makeSources({ canAddByUrl: false }) } };

export const GuestEmpty: Story = {
  args: {
    sources: makeSources({ canAddByUrl: false, sources: [], pagination: paginate(0, 0) }),
  },
};

export const ErrorState: Story = { args: { sources: makeSources({ status: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };

export const OwnFeedDark: Story = { ...OwnFeed, globals: { theme: 'dark' } };

export const CheckingDark: Story = { ...Checking, globals: { theme: 'dark' } };

export const SavedDark: Story = { ...Saved, globals: { theme: 'dark' } };

export const FailedDark: Story = { ...Failed, globals: { theme: 'dark' } };
