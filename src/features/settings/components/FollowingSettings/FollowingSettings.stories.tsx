import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { type FollowTarget, followTargetFixtures, toCrest } from '@/features/following';
import {
  buildFollowing,
  type FollowingColumn,
  type FollowingSettingsState,
} from '../../hooks/useFollowingSettings';
import { paginate, PER_PAGE } from '../../hooks/usePager';
import { FollowingSettings } from './FollowingSettings';

const { clubs, competitions, suggestions } = buildFollowing(followTargetFixtures);
const toRow = (t: FollowTarget) => ({
  id: t.id,
  name: t.name,
  detail: t.detail,
  crest: toCrest(t),
});

const column = (targets: FollowTarget[], page = 0): FollowingColumn => {
  const pagination = paginate(targets.length, page);
  const rows = targets
    .slice(pagination.page * PER_PAGE, (pagination.page + 1) * PER_PAGE)
    .map(toRow);
  return {
    rows,
    emptyRows: PER_PAGE - rows.length,
    pagination,
    setPage: fn(),
  };
};

const makeFollowing = (
  overrides: Partial<FollowingSettingsState> = {},
): FollowingSettingsState => ({
  status: 'ready',
  retry: fn(),
  total: clubs.length + competitions.length,
  clubs: column(clubs),
  competitions: column(competitions),
  suggestions: suggestions.map((t) => ({ id: t.id, name: t.name })),
  follow: fn(),
  unfollow: fn(),
  ...overrides,
});

// Every club in the catalog, to fill more than a page.
const allClubs = followTargetFixtures.filter((t) => t.kind === 'club');

const meta = {
  title: 'Settings/FollowingSettings',
  component: FollowingSettings,
  args: { following: makeFollowing(), onAddClick: fn() },
} satisfies Meta<typeof FollowingSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** More clubs than a page holds: Clubs pages on its own, Competitions stays whole. */
export const ManyClubs: Story = {
  args: {
    following: makeFollowing({
      total: allClubs.length + competitions.length,
      clubs: column(allClubs),
    }),
  },
};

export const Loading: Story = { args: { following: makeFollowing({ status: 'loading' }) } };

export const Empty: Story = {
  args: {
    following: makeFollowing({ total: 0, clubs: column([]), competitions: column([]) }),
  },
};

export const ErrorState: Story = { args: { following: makeFollowing({ status: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };
