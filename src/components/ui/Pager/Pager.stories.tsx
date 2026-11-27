import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Pager } from './Pager';

const meta = {
  title: 'UI/Pager',
  component: Pager,
  args: {
    label: 'News source pages',
    page: 0,
    pageCount: 2,
    from: 1,
    to: 5,
    total: 8,
    onPageChange: fn(),
  },
} satisfies Meta<typeof Pager>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstPage: Story = {};

export const LastPage: Story = { args: { page: 1, from: 6, to: 8 } };

export const SinglePage: Story = { args: { pageCount: 1, to: 4, total: 4 } };

export const Empty: Story = { args: { pageCount: 1, from: 0, to: 0, total: 0 } };

export const Dark: Story = { globals: { theme: 'dark' } };
