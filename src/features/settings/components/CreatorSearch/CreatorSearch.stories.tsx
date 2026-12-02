import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import {
  type CreatorSearchState,
  type FoundCreator,
  searchCreators,
  toFoundCreators,
} from '../../hooks/useCreatorSearch';
import { creatorFixtures, creatorResultFixtures } from '../../mocks/fixtures';
import type { Discovery } from '../../types/settings.types';
import { CreatorSearch } from './CreatorSearch';

const crestFor = (name: string) => {
  const target = followTargetFixtures.find((t) => t.name === name);
  return target ? toCrest(target) : null;
};

// Everything the mock directories find, as the mock admin sees it.
const everything = toFoundCreators(creatorResultFixtures, creatorFixtures, followTargetFixtures);

const makeSearch = (
  discovery: Partial<Discovery> = {},
  state: Partial<CreatorSearchState> = {},
  found: FoundCreator[] = everything,
): CreatorSearchState => {
  const current: Discovery = {
    query: 'reds',
    submitted: 'reds',
    platform: 'all',
    club: null,
    ...discovery,
  };
  const results = searchCreators(found, followTargetFixtures, current);
  return {
    ...current,
    ...results,
    status: current.submitted === null ? 'idle' : 'ready',
    failed: [],
    retry: fn(),
    results: results.results.map((c) => ({
      ...c,
      tags: c.covers.map((name) => ({ name, crest: crestFor(name) })),
    })),
    setQuery: fn(),
    run: fn(),
    clear: fn(),
    setPlatform: fn(),
    setClub: fn(),
    setFollowed: fn(),
    ...state,
  };
};

const link = { link: '', setLink: fn(), linkError: null, submitLink: fn(), canAddByLink: true };

const meta = {
  title: 'Settings/CreatorSearch',
  component: CreatorSearch,
  args: { search: makeSearch({ query: '', submitted: null }), creators: link },
} satisfies Meta<typeof CreatorSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Before a search: just the box and "Have a link?", as designed. */
export const Default: Story = {};

export const Loading: Story = { args: { search: makeSearch({}, { status: 'loading' }) } };

export const ErrorState: Story = { args: { search: makeSearch({}, { status: 'error' }) } };

export const Results: Story = { args: { search: makeSearch() } };

export const OneClubPodcasts: Story = {
  args: { search: makeSearch({ club: 'Liverpool', platform: 'podcast' }) },
};

export const Searched: Story = {
  args: {
    search: makeSearch(
      { query: 'kop', submitted: 'kop' },
      {},
      everything.filter((c) => /kop/i.test(c.name)),
    ),
  },
};

/** YouTube couldn't be reached, so only podcasts are listed. */
export const PartialFailure: Story = {
  args: {
    search: makeSearch(
      {},
      { failed: ['YouTube'] },
      everything.filter((c) => c.platform === 'podcast'),
    ),
  },
};

export const NoResults: Story = {
  args: { search: makeSearch({ query: 'zzz', submitted: 'zzz' }, {}, []) },
};

export const Empty: Story = {
  args: { search: makeSearch({ club: 'La Liga', platform: 'youtube' }) },
};

export const LinkError: Story = {
  args: {
    creators: {
      ...link,
      link: 'not a link',
      linkError: 'Enter a link that starts with http:// or https://.',
    },
  },
};

/** Anyone but the admin follows from search only: no "Have a link?". */
export const Guest: Story = { args: { creators: { ...link, canAddByLink: false } } };

export const Dark: Story = { args: { search: makeSearch() }, globals: { theme: 'dark' } };
