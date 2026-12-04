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
  kind: 'Blog',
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
    ? { ...s, label: s.name, kindLabel: s.kind ?? 'Other', activity: '', tags: [], removable: true }
    : {
        ...s,
        label: sourceLabel(s),
        kindLabel: s.kind ?? 'Other',
        activity: sourceActivity(s),
        tags: s.covers.map((name) => ({ name, crest: crestFor(name) })),
        // The admin's view: catalog sources can be removed too. A guest's rows set this false.
        removable: true,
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
    kind: '',
    setKind: fn(),
    // Empty until the user picks stars.
    rating: 0,
    setRating: fn(),
    submit: fn(),
    isChecking: false,
    status: '',
    error: null,
    kindError: null,
    ratingError: null,
    ...addFeed,
  },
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

/** The last page, where the user's own feed sits with its type. */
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

/** Add feed pressed with no stars picked: the stars are asked for, not the URL. */
export const NeedsStars: Story = {
  args: {
    sources: makeSources(
      {},
      { url: 'https://feeds.example.com/rss', ratingError: 'Pick a star rating for the feed.' },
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

export const ErrorState: Story = { args: { sources: makeSources({ status: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };

export const OwnFeedDark: Story = { ...OwnFeed, globals: { theme: 'dark' } };

export const CheckingDark: Story = { ...Checking, globals: { theme: 'dark' } };

export const FailedDark: Story = { ...Failed, globals: { theme: 'dark' } };
