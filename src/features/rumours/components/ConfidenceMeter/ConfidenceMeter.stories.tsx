import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfidenceMeter } from './ConfidenceMeter';

const meta = {
  title: 'Rumours/ConfidenceMeter',
  component: ConfidenceMeter,
  args: { value: 2.4, size: 'sm' },
} satisfies Meta<typeof ConfidenceMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const HalfSegment: Story = { args: { value: 2.8 } };

export const Confirmed: Story = { args: { value: 5 } };

export const Empty: Story = { args: { value: 0 } };

export const Large: Story = { args: { size: 'lg' } };
