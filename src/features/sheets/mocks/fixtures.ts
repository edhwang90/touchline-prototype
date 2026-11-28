import { buildFeedbackDashboard } from '../hooks/useFeedback';
import { sheetSchema } from '../schemas/sheet.schema';
import type { FeedbackDashboard, Sheet } from '../types/sheets.types';
import feedbackRows from './feedback.json';

/** The design's "now": Sat 28 Nov 2026, late afternoon. Use with the fixtures for stable dates. */
export const FEEDBACK_NOW = new Date('2026-11-28T17:21:00Z');

/** The mock feedback sheet: 14 Tally responses from November 2026. */
export const feedbackSheetFixture: Sheet = sheetSchema.parse(feedbackRows);

/** The mock sheet's dashboard at FEEDBACK_NOW, in UTC, for tests and Storybook. */
export const feedbackDashboardFixture: FeedbackDashboard = buildFeedbackDashboard(
  feedbackSheetFixture,
  FEEDBACK_NOW,
  'UTC',
);
