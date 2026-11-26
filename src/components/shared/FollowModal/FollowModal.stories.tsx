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
      { id: 'ft-chelsea', name: 'Chelsea', kindLabel: 'Club · Premier League' },
      { id: 'ft-arsenal', name: 'Arsenal', kindLabel: 'Club · Premier League' },
      { id: 'ft-napoli', name: 'Napoli', kindLabel: 'Club · Serie A' },
      { id: 'ft-bayern', name: 'Bayern', kindLabel: 'Club · Bundesliga' },
      { id: 'ft-serie-a', name: 'Serie A', kindLabel: 'League · Italy' },
    ],
    follow: fn(),
  },
} satisfies Meta<typeof FollowModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Searching: Story = {
  args: {
    query: 'bund',
    suggestions: [{ id: 'ft-bundesliga', name: 'Bundesliga', kindLabel: 'League · Germany' }],
  },
};

export const NoMatches: Story = { args: { query: 'zzz', suggestions: [] } };
