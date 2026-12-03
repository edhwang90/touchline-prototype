import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FollowingRail, type FollowingRailItem } from './FollowingRail';

const items: FollowingRailItem[] = [
  { name: 'Liverpool', crest: { code: 'LI', kind: 'club' }, showing: true },
  { name: 'Real Madrid', crest: { code: 'RM', kind: 'club' }, showing: true },
  { name: 'Premier League', crest: { code: 'PL', kind: 'league' }, showing: true },
  { name: 'La Liga', crest: { code: 'LL', kind: 'league' }, showing: true },
  { name: 'Champions League', crest: { code: 'CL', kind: 'league' }, showing: true },
];

const meta = {
  title: 'Shared/FollowingRail',
  component: FollowingRail,
  args: {
    items,
    allShowing: true,
    onToggle: fn(),
    onToggleAll: fn(),
    onSolo: fn(),
    onAddClick: fn(),
  },
} satisfies Meta<typeof FollowingRail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Everything shows in the feed, each with an eye. */
export const Default: Story = {};

/** Some hidden: muted, with a slashed eye, and Everything off. */
export const SomeHidden: Story = {
  args: {
    allShowing: false,
    items: items.map((item) => ({
      ...item,
      showing: item.name === 'Liverpool' || item.name === 'Champions League',
    })),
  },
};

export const Empty: Story = { args: { items: [] } };

export const JustFollowed: Story = {
  args: {
    items: [
      ...items,
      { name: 'Napoli', crest: { code: 'NA', kind: 'club' }, isNew: true, showing: true },
    ],
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
