import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import { creatorFixtures } from '../../mocks/fixtures';
import type { Discovery } from '../../types/settings.types';
import { CreatorSearch } from './CreatorSearch';

const crestFor = (name: string) => {
  const target = followTargetFixtures.find((t) => t.name === name);
  return target ? toCrest(target) : null;
};

const makeSearch = (discovery: Partial<Discovery> = {}): CreatorSearchState => {
  const state: Discovery = { query: '', searched: true, platform: 'all', club: null, ...discovery };
  const results = searchCreators(creatorFixtures, followTargetFixtures, state);
  return {
    ...state,
    ...results,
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
  };
};

const link = { link: '', setLink: fn(), linkError: null, submitLink: fn(), canAddByLink: true };

const meta = {
  title: 'Settings/CreatorSearch',
  component: CreatorSearch,
  args: { search: makeSearch({ searched: false }), creators: link },
} satisfies Meta<typeof CreatorSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Before a search: just the box and "Have a link?", as designed. */
export const Default: Story = {};

export const Results: Story = { args: { search: makeSearch() } };

export const OneClubPodcasts: Story = {
  args: { search: makeSearch({ club: 'Liverpool', platform: 'podcast' }) },
};

export const Searched: Story = { args: { search: makeSearch({ query: 'kop' }) } };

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

/** A guest follows from the directory: no "Have a link?". */
export const Guest: Story = { args: { creators: { ...link, canAddByLink: false } } };

export const Dark: Story = { args: { search: makeSearch() }, globals: { theme: 'dark' } };
