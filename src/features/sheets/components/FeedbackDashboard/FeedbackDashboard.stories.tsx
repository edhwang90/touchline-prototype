import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import { FeedbackDashboard } from './FeedbackDashboard';

const meta = {
  title: 'Sheets/FeedbackDashboard',
  component: FeedbackDashboard,
  args: { feedback: { status: 'ready', dashboard: feedbackDashboardFixture } },
} satisfies Meta<typeof FeedbackDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The 14 mock Tally responses: stat cards, responses per day, and a chart per question. */
export const Default: Story = {};

export const Loading: Story = { args: { feedback: { status: 'loading' } } };

export const Empty: Story = {
  args: { feedback: { status: 'ready', dashboard: { ...feedbackDashboardFixture, total: 0 } } },
};

/** What the admin sees before the sheet's ID is set in app_settings. */
export const ErrorState: Story = {
  args: {
    feedback: {
      status: 'error',
      message: 'Set app_settings.feedback_sheet_id to the sheet’s ID.',
      retry: fn(),
    },
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
