// Sheets: the feedback Google Sheet, read from the Google Sheets API, as a dashboard.
export { FeedbackChart } from './components/FeedbackChart';
export type { FeedbackChartProps } from './components/FeedbackChart';
export { FeedbackDashboard } from './components/FeedbackDashboard';
export type { FeedbackDashboardProps } from './components/FeedbackDashboard';
export {
  buildFeedbackDashboard,
  classifyColumn,
  feedbackKeys,
  parseTimestamp,
  PER_DAY_DAYS,
  useFeedback,
} from './hooks/useFeedback';
export type { FeedbackState } from './hooks/useFeedback';
export type {
  Bar,
  Breakdown,
  ColumnKind,
  FeedbackDashboard as FeedbackDashboardData,
  FeedbackStat,
  Sheet,
} from './types/sheets.types';
export { feedbackDashboardFixture, feedbackSheetFixture, FEEDBACK_NOW } from './mocks/fixtures';
export { describeGoogleError, sheetsService, toSheet } from './services/sheetsService';
