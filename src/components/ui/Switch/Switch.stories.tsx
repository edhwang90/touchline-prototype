import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Switch } from './Switch';

const meta = {
  title: 'UI/Switch',
  component: Switch,
  args: { label: 'Turn off Beat reporter', checked: true, onChange: fn() },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const On: Story = {};

export const Off: Story = { args: { label: 'Turn on Aggregator', checked: false } };

export const Dark: Story = { globals: { theme: 'dark' } };

export const DarkOff: Story = { args: { checked: false }, globals: { theme: 'dark' } };
