import type { Meta, StoryObj } from '@storybook/react-vite';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import { FeedbackChart } from './FeedbackChart';

const [rating, choice] = feedbackDashboardFixture.breakdowns;

const meta = {
  title: 'Sheets/FeedbackChart',
  component: FeedbackChart,
  args: {
    title: 'Responses per day, last 30 days',
    type: 'column',
    barLabel: 'Day',
    bars: feedbackDashboardFixture.perDay ?? [],
  },
} satisfies Meta<typeof FeedbackChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Responses per day: one column a day, ending today. */
export const PerDay: Story = {};

/** A rating question: the whole scale in order, zeros included. */
export const Rating: Story = {
  args: { title: rating?.question ?? '', barLabel: 'Answer', bars: rating?.bars ?? [] },
};

/** A multiple-choice question: options as bars, most picked first. */
export const Choice: Story = {
  args: {
    title: choice?.question ?? '',
    type: 'bar',
    barLabel: 'Answer',
    bars: choice?.bars ?? [],
  },
};

/** No responses in the window: every column at zero. */
export const Empty: Story = {
  args: { bars: (feedbackDashboardFixture.perDay ?? []).map((bar) => ({ ...bar, count: 0 })) },
};

export const Dark: Story = { globals: { theme: 'dark' } };

export const DarkChoice: Story = { args: Choice.args, globals: { theme: 'dark' } };
