import { ExternalLink } from 'lucide-react';
import { ClubCrest } from '@/components/shared/ClubCrest';
import { useCrest } from '@/features/following';
import { formatDayMonth, formatDaysAgo, formatLastSeen, formatStoryDate } from '@/utils';
import {
  DEAL_STAGES,
  DIRECTION_LABEL,
  STAGE_LABEL,
  STANCE_LABEL,
  WINDOW_LABEL,
} from '../../schemas/rumorThread.schema';
import type { ReportStance, ThreadSummary } from '../../types/rumors.types';
import { ConfidenceMeter } from '../ConfidenceMeter';
import './ThreadDetail.scss';

/** Props for ThreadDetail. */
export interface ThreadDetailProps {
  /** The selected thread, or null when there is nothing to show. */
  summary: ThreadSummary | null;
  /** For "16 days ago" and "14:05 today". */
  now: Date;
}

const WEEK_LABELS = ['3 wks ago', '2 wks', 'Last wk', 'This wk'];

const STANCE_ICON: Partial<Record<ReportStance, string>> = { confirms: '✓', fee_agreed: '€' };

// Bar heights come in 11 steps (see .thread-detail-bar-h* in the SCSS), so no inline styles.
const barLevel = (count: number, max: number) =>
  count === 0 ? 0 : Math.max(1, Math.round((count / max) * 10));

const stageStep = (index: number, current: number) =>
  index < current ? 'done' : index === current ? 'current' : 'todo';

const SourceStars = ({ rating }: { rating: number }) => (
  <span
    className="thread-detail-stars"
    role="img"
    aria-label={`Source reliability: ${rating} out of 5 stars`}
  >
    <span className="thread-detail-stars-on">{'★'.repeat(rating)}</span>
    <span className="thread-detail-stars-off">{'★'.repeat(5 - rating)}</span>
  </span>
);

/** The selected rumor: deal stage, confidence, reports per week, first report and the timeline. */
export const ThreadDetail = ({ summary, now }: ThreadDetailProps) => {
  const crest = useCrest(summary?.thread.club ?? '');
  if (!summary) return <main className="thread-detail" />;

  const { thread, stage, confidence, weeklyCounts, firstReport, lastReport } = summary;
  const currentStage = DEAL_STAGES.indexOf(stage);
  const busiestWeek = Math.max(...weeklyCounts);

  return (
    <main className="thread-detail">
      <header>
        <p className="thread-detail-meta">
          {crest && <ClubCrest {...crest} size="xs" />}
          {thread.club} · {DIRECTION_LABEL[thread.direction]} · {WINDOW_LABEL[thread.window]}
        </p>
        <h2 className="thread-detail-title">{thread.title}</h2>
        <p className="thread-detail-summary">{thread.summary}</p>
        <p className="thread-detail-why">Tracked because you follow {thread.club}</p>
      </header>

      <section aria-label="Deal stage">
        <ol className="thread-detail-stages">
          {DEAL_STAGES.map((s, i) => (
            <li
              key={s}
              className={`thread-detail-stage thread-detail-stage-${stageStep(i, currentStage)}`}
              aria-current={i === currentStage ? 'step' : undefined}
            >
              {STAGE_LABEL[s]}
            </li>
          ))}
        </ol>
      </section>

      <div className="thread-detail-stats">
        <section className="thread-detail-stat" aria-labelledby="thread-detail-confidence">
          <h3 id="thread-detail-confidence" className="thread-detail-label">
            Confidence
          </h3>
          <p className="thread-detail-score">
            <span className="thread-detail-big">{confidence.toFixed(1)}</span>
            <span className="thread-detail-out-of">/ 5</span>
          </p>
          <ConfidenceMeter value={confidence} size="lg" />
          <p className="thread-detail-note">Weighted by your source ratings</p>
        </section>

        <section className="thread-detail-stat" aria-labelledby="thread-detail-reports">
          <h3 id="thread-detail-reports" className="thread-detail-label">
            Reports
          </h3>
          <div
            className="thread-detail-weeks"
            role="img"
            aria-label={`Reports per week, oldest to newest: ${weeklyCounts.join(', ')}`}
          >
            {weeklyCounts.map((count, i) => (
              <span key={WEEK_LABELS[i]} className="thread-detail-week">
                <span className="thread-detail-week-count" aria-hidden="true">
                  {count}
                </span>
                <span
                  className={`thread-detail-bar thread-detail-bar-h${barLevel(count, busiestWeek)}`}
                />
              </span>
            ))}
          </div>
          <div className="thread-detail-week-labels" aria-hidden="true">
            {WEEK_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </section>

        <section className="thread-detail-stat" aria-labelledby="thread-detail-first">
          <h3 id="thread-detail-first" className="thread-detail-label">
            First reported
          </h3>
          <p className="thread-detail-first-date">{formatDayMonth(firstReport.publishedAt)}</p>
          <p className="thread-detail-first-source">
            by <strong>{firstReport.source.name}</strong>
            <SourceStars rating={firstReport.source.rating} />
          </p>
          <p className="thread-detail-note">{formatDaysAgo(firstReport.publishedAt, now)}</p>
          <p className="thread-detail-note-tight">
            Last report {formatLastSeen(lastReport.publishedAt, now)}
          </p>
        </section>
      </div>

      <section className="thread-detail-timeline" aria-labelledby="thread-detail-timeline">
        <h3 id="thread-detail-timeline" className="thread-detail-label">
          How it developed · newest first
        </h3>
        <ol className="thread-detail-reports">
          {thread.reports.map((report) => {
            const { day, time } = formatStoryDate(report.publishedAt);
            const icon = STANCE_ICON[report.stance];
            return (
              <li key={report.id} className="thread-detail-report">
                <time className="thread-detail-report-time" dateTime={report.publishedAt}>
                  <span>{day}</span>
                  <span className="thread-detail-report-clock">{time}</span>
                </time>
                <span className="thread-detail-rail" aria-hidden="true">
                  <span className={`thread-detail-dot thread-detail-dot-${report.stance}`} />
                </span>
                <div className="thread-detail-report-card">
                  <div className="thread-detail-report-head">
                    <span className={`thread-detail-stance thread-detail-stance-${report.stance}`}>
                      {icon && <span aria-hidden="true">{icon} </span>}
                      {STANCE_LABEL[report.stance]}
                    </span>
                    <span className="thread-detail-source">{report.source.name}</span>
                    <SourceStars rating={report.source.rating} />
                    {report.movedTo && (
                      <span className="thread-detail-moved">
                        Moved to {STAGE_LABEL[report.movedTo]}
                      </span>
                    )}
                  </div>
                  <p className="thread-detail-claim">
                    <a
                      className="thread-detail-claim-link"
                      href={report.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {report.claim}
                      <ExternalLink
                        className="thread-detail-new-tab"
                        size={14}
                        aria-hidden="true"
                      />
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
};
