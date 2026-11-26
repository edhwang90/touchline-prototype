import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FollowingRail } from './FollowingRail';

const meta = {
  title: 'Shared/FollowingRail',
  component: FollowingRail,
  args: {
    items: [
      { name: 'Liverpool', crest: { code: 'LI', kind: 'club', tone: 'red' } },
      { name: 'Real Madrid', crest: { code: 'RM', kind: 'club', tone: 'indigo' } },
      { name: 'Premier League', crest: { code: 'PL', kind: 'league', tone: 'accent' } },
      { name: 'La Liga', crest: { code: 'LL', kind: 'league', tone: 'accent' } },
      { name: 'Champions League', crest: { code: 'CL', kind: 'league', tone: 'accent' } },
    ],
    selected: null,
    onSelect: fn(),
    onAddClick: fn(),
  },
} satisfies Meta<typeof FollowingRail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ClubSelected: Story = { args: { selected: 'Liverpool' } };

export const Empty: Story = { args: { items: [] } };

export const JustFollowed: Story = {
  args: {
    items: [
      ...meta.args.items,
      { name: 'Napoli', crest: { code: 'NA', kind: 'club', tone: 'neutral' }, isNew: true },
    ],
  },
};
