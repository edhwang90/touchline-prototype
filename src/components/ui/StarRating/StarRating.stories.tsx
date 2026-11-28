import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { StarRating } from './StarRating';

const meta = {
  title: 'UI/StarRating',
  component: StarRating,
  args: { label: 'Reliability for Beat reporter', value: 4, onChange: fn() },
} satisfies Meta<typeof StarRating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FiveStars: Story = { args: { value: 5 } };

export const OneStar: Story = { args: { value: 1 } };

/** Nothing picked yet: every star empty, and "–/5". */
export const NoneYet: Story = { args: { value: 0 } };

export const Dark: Story = { globals: { theme: 'dark' } };
