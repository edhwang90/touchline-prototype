import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import {
  buildNewsSources,
  type NewsSourcesState,
  sourceActivity,
  sourceLabel,
} from '../../hooks/useNewsSources';
import { paginate } from '../../hooks/usePager';
import { newsSourceFixtures } from '../../mocks/fixtures';
import { NewsSourcesSettings } from './NewsSourcesSettings';

const { listed, suggestions } = buildNewsSources(newsSourceFixtures);
const crestFor = (name: string) => {
  const target = followTargetFixtures.find((t) => t.name === name);
  return target ? toCrest(target) : null;
};

const makeSources = (overrides: Partial<NewsSourcesState> = {}): NewsSourcesState => ({
  status: 'ready',
  retry: fn(),
  pagination: paginate(listed.length, 0),
  setPage: fn(),
  sources: listed.slice(0, 5).map((s) => ({
    ...s,
    label: sourceLabel(s),
    activity: sourceActivity(s),
    tags: s.covers.map((name) => ({ name, crest: crestFor(name) })),
  })),
  suggestions,
  setEnabled: fn(),
  setRating: fn(),
  remove: fn(),
  add: fn(),
  url: '',
  setUrl: fn(),
  urlError: null,
  submitUrl: fn(),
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

export const InvalidUrl: Story = {
  args: {
    sources: makeSources({
      url: 'not a feed',
      urlError: 'Enter a feed URL that starts with http:// or https://.',
    }),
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
