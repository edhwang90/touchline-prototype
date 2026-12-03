import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import {
  type CreatorSearchState,
  type FoundCreator,
  SEARCH_PER_PAGE,
  searchCreators,
  toFoundCreators,
} from '../../hooks/useCreatorSearch';
import { paginate } from '../../hooks/usePager';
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
  page = 0,
): CreatorSearchState => {
  const current: Discovery = {
    query: 'reds',
    submitted: 'reds',
    platform: 'all',
    club: null,
    ...discovery,
  };
  const results = searchCreators(found, followTargetFixtures, current);
  const pagination = paginate(results.results.length, page, SEARCH_PER_PAGE);
  return {
    ...current,
    ...results,
    status: current.submitted === null ? 'idle' : 'ready',
    failed: [],
    retry: fn(),
    results: results.results.slice(pagination.from - 1, pagination.to).map((c) => ({
      ...c,
      tags: c.covers.map((name) => ({ name, crest: crestFor(name) })),
    })),
    pagination,
    setPage: fn(),
    isOpen: true,
    open: fn(),
    close: fn(),
    setQuery: fn(),
    run: fn(),
    clear: fn(),
    setPlatform: fn(),
    setClub: fn(),
    setFollowed: fn(),
    ...state,
  };
};

const meta = {
  title: 'Settings/CreatorSearch',
  component: CreatorSearch,
  args: { search: makeSearch({ query: '', submitted: null }, { isOpen: false }) },
} satisfies Meta<typeof CreatorSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed: the search box, which opens the search modal. */
export const Default: Story = {};

/** The search modal, open before a search. */
export const Open: Story = { args: { search: makeSearch({ query: '', submitted: null }) } };

export const Loading: Story = { args: { search: makeSearch({}, { status: 'loading' }) } };

export const ErrorState: Story = { args: { search: makeSearch({}, { status: 'error' }) } };

export const Results: Story = { args: { search: makeSearch() } };

export const SecondPage: Story = { args: { search: makeSearch({}, {}, everything, 1) } };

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

export const Dark: Story = { args: { search: makeSearch() }, globals: { theme: 'dark' } };
