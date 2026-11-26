import { ClubCrest } from '@/components/shared/ClubCrest';
import { useCrest } from '@/features/following';
import { formatLastSeen } from '@/utils';
import { DIRECTION_LABEL, STAGE_LABEL, WINDOW_LABEL } from '../../schemas/rumourThread.schema';
import type { DealStage, ThreadSummary } from '../../types/rumours.types';
import { ConfidenceMeter } from '../ConfidenceMeter';
import './ThreadCard.scss';

/** Props for ThreadCard. */
export interface ThreadCardProps {
  summary: ThreadSummary;
  /** For "14:05 today" and similar. */
  now: Date;
  isSelected: boolean;
  onSelect: () => void;
}

const isDone = (stage: DealStage) => stage === 'fee_agreed' || stage === 'signed';

/** One rumour thread in the tracker list: club, stage, title, move, confidence and activity. */
export const ThreadCard = ({ summary, now, isSelected, onSelect }: ThreadCardProps) => {
  const { thread, stage, confidence, newCount, lastReport } = summary;
  const reportCount = thread.reports.length;
  const crest = useCrest(thread.club);

  return (
    <button
      type="button"
      className={isSelected ? 'thread-card thread-card-selected' : 'thread-card'}
      aria-current={isSelected ? 'true' : undefined}
      onClick={onSelect}
    >
      <span className="thread-card-top">
        <span className="thread-card-club">
          {crest && <ClubCrest {...crest} size="xs" />}
          {thread.club}
        </span>
        <span className={`thread-card-stage thread-card-stage-${isDone(stage) ? 'done' : 'open'}`}>
          {STAGE_LABEL[stage]}
        </span>
      </span>
      <span className="thread-card-title">{thread.title}</span>
      <span className="thread-card-meta">
        {DIRECTION_LABEL[thread.direction]} · {WINDOW_LABEL[thread.window]}
      </span>
      <span className="thread-card-bottom">
        <span className="thread-card-confidence">
          <ConfidenceMeter value={confidence} />
          <span className="thread-card-score" aria-hidden="true">
            {confidence.toFixed(1)}
          </span>
        </span>
        <span>
          {reportCount} {reportCount === 1 ? 'report' : 'reports'} ·{' '}
          {formatLastSeen(lastReport.publishedAt, now)}
        </span>
      </span>
      {newCount > 0 && <span className="thread-card-new">{newCount} new</span>}
    </button>
  );
};
