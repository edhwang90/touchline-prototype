import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Follow' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = {};

export const Primary: Story = {
  args: { variant: 'primary', children: 'View match' },
};

export const Pill: Story = {
  args: { variant: 'pill', pressed: false, children: 'Transfers' },
};

export const PillPressed: Story = {
  args: { variant: 'pill', pressed: true, children: 'All' },
};

export const Disabled: Story = {
  args: { disabled: true, children: 'Loading…' },
};
