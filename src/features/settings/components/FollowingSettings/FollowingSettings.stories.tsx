import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { followTargetFixtures, toCrest } from '@/features/following';
import { buildFollowing, type FollowingSettingsState } from '../../hooks/useFollowingSettings';
import { paginate } from '../../hooks/usePager';
import { FollowingSettings } from './FollowingSettings';

const { followed, suggestions } = buildFollowing(followTargetFixtures);
const toRow = (t: (typeof followed)[number]) => ({
  id: t.id,
  name: t.name,
  detail: t.detail,
  crest: toCrest(t),
});

const makeFollowing = (
  overrides: Partial<FollowingSettingsState> = {},
): FollowingSettingsState => ({
  status: 'ready',
  retry: fn(),
  pagination: paginate(followed.length, 0),
  setPage: fn(),
  clubs: followed.filter((t) => t.kind === 'club').map(toRow),
  competitions: followed.filter((t) => t.kind === 'league').map(toRow),
  suggestions: suggestions.map((t) => ({ id: t.id, name: t.name })),
  follow: fn(),
  unfollow: fn(),
  ...overrides,
});

const meta = {
  title: 'Settings/FollowingSettings',
  component: FollowingSettings,
  args: { following: makeFollowing(), onAddClick: fn() },
} satisfies Meta<typeof FollowingSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { following: makeFollowing({ status: 'loading' }) } };

export const Empty: Story = {
  args: {
    following: makeFollowing({ clubs: [], competitions: [], pagination: paginate(0, 0) }),
  },
};

export const ErrorState: Story = { args: { following: makeFollowing({ status: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };
