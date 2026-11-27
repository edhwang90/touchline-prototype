import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Chip } from './Chip';

const meta = {
  title: 'UI/Chip',
  component: Chip,
  args: { label: 'Chelsea', 'aria-label': 'Follow Chelsea', onClick: fn() },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDetail: Story = {
  args: {
    label: 'Regional paper',
    detail: 'Covers Liverpool',
    'aria-label': 'Add Regional paper as a news source',
  },
};

export const Dark: Story = { args: WithDetail.args, globals: { theme: 'dark' } };
