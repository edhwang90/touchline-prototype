import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PinButton } from './PinButton';

const meta = {
  title: 'Live scores/PinButton',
  component: PinButton,
  args: { pinned: false, matchName: 'Aston Villa v Man City', onClick: fn() },
} satisfies Meta<typeof PinButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unpinned: Story = {};

export const Pinned: Story = { args: { pinned: true, matchName: 'Liverpool v Chelsea' } };
