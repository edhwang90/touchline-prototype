import type { Meta, StoryObj } from '@storybook/react-vite';
import { Eye } from 'lucide-react';
import { userEvent, within } from 'storybook/test';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'UI/Tooltip',
  component: Tooltip,
  args: {
    trigger: <Eye size={15} aria-label="Showing" />,
    children: 'Double-click for exclusive filter',
  },
  // Hovers the trigger so the story shows the bubble.
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByLabelText('Showing'));
  },
  // Centred, so the bubble above the trigger has room.
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Lined up with the trigger's right edge, for a trigger at the right of a narrow panel. */
export const AlignedToEnd: Story = { args: { align: 'end' } };

/** Any markup as the content. */
export const RichContent: Story = {
  args: {
    children: (
      <>
        Double-click for <strong>exclusive</strong> filter
      </>
    ),
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
