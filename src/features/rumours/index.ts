// Rumour tracker: threads grouped by club, deal stage, confidence, weekly reports and the timeline.
export { ConfidenceMeter } from './components/ConfidenceMeter';
export type { ConfidenceMeterProps } from './components/ConfidenceMeter';
export { ThreadCard } from './components/ThreadCard';
export type { ThreadCardProps } from './components/ThreadCard';
export { ThreadDetail } from './components/ThreadDetail';
export type { ThreadDetailProps } from './components/ThreadDetail';
export { ThreadList } from './components/ThreadList';
export type { ThreadListProps } from './components/ThreadList';
export {
  buildTracker,
  rumoursKeys,
  summarizeThread,
  THREADS_PER_CLUB,
  useRumourTracker,
} from './hooks/useRumourTracker';
export type { RumourTrackerState, TrackerUi } from './hooks/useRumourTracker';
export type {
  ClubChip,
  ClubGroup,
  DealStage,
  ReportStance,
  RumourReport,
  RumourThread,
  RumourTracker,
  ThreadSummary,
} from './types/rumours.types';
export { FIXTURE_NOW, rumourThreadFixtures, threadFixture } from './mocks/fixtures';
