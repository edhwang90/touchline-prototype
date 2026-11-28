import type { Meta, StoryObj } from '@storybook/react-vite';
import { feedbackDashboardFixture } from '../../mocks/fixtures';
import type { ChartForm } from '../../types/sheets.types';
import { FeedbackChart } from './FeedbackChart';

const chartOf = (form: ChartForm) =>
  feedbackDashboardFixture.breakdowns.find((breakdown) => breakdown.chart === form);
const rating = chartOf('column');
const pie = chartOf('pie');
const words = chartOf('wordcloud');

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
    title: 'What is your feedback about?',
    type: 'bar',
    barLabel: 'Answer',
    bars: [
      { label: 'Live scores', count: 4 },
      { label: 'News feed', count: 4 },
      { label: 'Rumors', count: 3 },
      { label: 'Something else', count: 3 },
    ],
  },
};

/** The interest question: each option's share, in category colors, labelled on the slice. */
export const Pie: Story = {
  args: { title: pie?.question ?? '', type: 'pie', barLabel: 'Answer', bars: pie?.bars ?? [] },
};

/** The "what else" question: words sized by how many responses use them. */
export const WordCloud: Story = {
  args: {
    title: words?.question ?? '',
    type: 'wordcloud',
    barLabel: 'Word',
    bars: words?.bars ?? [],
  },
};

/** No responses in the window: every column at zero. */
export const Empty: Story = {
  args: { bars: (feedbackDashboardFixture.perDay ?? []).map((bar) => ({ ...bar, count: 0 })) },
};

export const Dark: Story = { globals: { theme: 'dark' } };

export const DarkPie: Story = { args: Pie.args, globals: { theme: 'dark' } };

export const DarkWordCloud: Story = { args: WordCloud.args, globals: { theme: 'dark' } };
