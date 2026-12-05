import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { panelMatch } from '../../mocks/fixtures';
import { LiveMatchRow } from './LiveMatchRow';

const meta = {
  title: 'Live scores/LiveMatchRow',
  component: LiveMatchRow,
  decorators: [
    (Story) => (
      <ul className="storybook-list storybook-narrow">
        <Story />
      </ul>
    ),
  ],
  args: { match: panelMatch('m-avl-mci'), onTogglePin: fn() },
} satisfies Meta<typeof LiveMatchRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const HalfTime: Story = { args: { match: panelMatch('m-new-tot') } };

export const Pinned: Story = { args: { match: { ...panelMatch('m-avl-mci'), pinned: true } } };
