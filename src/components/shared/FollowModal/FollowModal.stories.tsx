import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FollowModal } from './FollowModal';

const meta = {
  title: 'Shared/FollowModal',
  component: FollowModal,
  args: {
    isOpen: true,
    close: fn(),
    query: '',
    setQuery: fn(),
    suggestions: [
      { id: 'ft-chelsea', name: 'Chelsea', kindLabel: 'Club · Premier League', followed: false },
      { id: 'ft-arsenal', name: 'Arsenal', kindLabel: 'Club · Premier League', followed: false },
      { id: 'ft-napoli', name: 'Napoli', kindLabel: 'Club · Serie A', followed: false },
      { id: 'ft-bayern', name: 'Bayern', kindLabel: 'Club · Bundesliga', followed: false },
      { id: 'ft-serie-a', name: 'Serie A', kindLabel: 'League · Italy', followed: false },
    ],
    follow: fn(),
    unfollow: fn(),
  },
} satisfies Meta<typeof FollowModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Searching: Story = {
  args: {
    query: 'bund',
    suggestions: [
      { id: 'ft-bundesliga', name: 'Bundesliga', kindLabel: 'League · Germany', followed: false },
    ],
  },
};

export const WithFollowed: Story = {
  args: {
    query: 'liv',
    suggestions: [
      { id: 'ft-liverpool', name: 'Liverpool', kindLabel: 'Club · Premier League', followed: true },
    ],
  },
};

export const NoMatches: Story = { args: { query: 'zzz', suggestions: [] } };
