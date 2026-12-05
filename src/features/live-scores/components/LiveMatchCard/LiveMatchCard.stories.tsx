import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { panelMatch } from '../../mocks/fixtures';
import { LiveMatchCard } from './LiveMatchCard';

const meta = {
  title: 'Live scores/LiveMatchCard',
  component: LiveMatchCard,
  decorators: [
    (Story) => (
      <div className="storybook-narrow">
        <Story />
      </div>
    ),
  ],
  args: { match: panelMatch('m-rma-sev'), onTogglePin: fn() },
} satisfies Meta<typeof LiveMatchCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Level: Story = { args: { match: panelMatch('m-liv-che') } };

export const HalfTime: Story = { args: { match: { ...panelMatch('m-new-tot'), pinned: true } } };

export const NoEvents: Story = {
  args: { match: { ...panelMatch('m-avl-mci'), pinned: true, lastEvent: null } },
};
