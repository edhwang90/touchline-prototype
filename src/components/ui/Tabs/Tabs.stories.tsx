import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Tabs } from './Tabs';

const meta = {
  title: 'UI/Tabs',
  component: Tabs,
  args: {
    label: 'Which matches',
    value: 'following',
    onChange: fn(),
    tabs: [
      { value: 'following', label: 'Following', count: 4 },
      { value: 'all', label: 'All matches', count: 9 },
    ],
    children: <p>Panel content</p>,
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SecondSelected: Story = { args: { value: 'all' } };

export const Pill: Story = {
  args: {
    label: 'Platform',
    variant: 'pill',
    value: 'all',
    tabs: [
      { value: 'all', label: 'All', count: 10 },
      { value: 'podcast', label: 'Podcasts', count: 5 },
      { value: 'youtube', label: 'YouTube', count: 2 },
    ],
  },
};

export const PillDark: Story = { args: Pill.args, globals: { theme: 'dark' } };

export const WithoutCounts: Story = {
  args: {
    tabs: [
      { value: 'following', label: 'Following' },
      { value: 'all', label: 'All matches' },
    ],
  },
};
