import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { paginate } from '@/features/settings';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import { FeedbackDashboard } from './FeedbackDashboard';

const meta = {
  title: 'Sheets/FeedbackDashboard',
  component: FeedbackDashboard,
  args: {
    feedback: {
      status: 'ready',
      dashboard: feedbackDashboardFixture,
      responseRows: feedbackDashboardFixture.responses.rows.slice(0, 5),
      pagination: paginate(feedbackDashboardFixture.responses.rows.length, 0),
      setPage: fn(),
    },
  },
} satisfies Meta<typeof FeedbackDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The 14 mock Tally responses: stats, responses per day, both questions, written answers. */
export const Default: Story = {};

export const Loading: Story = { args: { feedback: { status: 'loading' } } };

export const Empty: Story = {
  args: {
    feedback: {
      status: 'ready',
      dashboard: { ...feedbackDashboardFixture, total: 0 },
      responseRows: [],
      pagination: paginate(0, 0),
      setPage: fn(),
    },
  },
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
