import type { Meta, StoryObj } from '@storybook/react-vite';
import { summarizeThread } from '../../hooks/useRumourTracker';
import { FIXTURE_NOW, threadFixture } from '../../mocks/fixtures';
import { ThreadDetail } from './ThreadDetail';

const summary = (id: string) => summarizeThread(threadFixture(id), FIXTURE_NOW);

const meta = {
  title: 'Rumours/ThreadDetail',
  component: ThreadDetail,
  parameters: { layout: 'fullscreen' },
  args: { summary: summary('rt-winger'), now: FIXTURE_NOW },
} satisfies Meta<typeof ThreadDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FeeAgreed: Story = { args: { summary: summary('rt-midfielder') } };

export const Signed: Story = { args: { summary: summary('rt-keeper') } };

export const Denied: Story = { args: { summary: summary('rt-rmloan') } };

export const NothingSelected: Story = { args: { summary: null } };
