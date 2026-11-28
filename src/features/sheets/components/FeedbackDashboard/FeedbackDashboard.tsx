import { useId } from 'react';
import { Button, Pager } from '@/components/ui';
import { type FeedbackState, PER_DAY_DAYS } from '../../hooks/useFeedback';
import { FeedbackChart } from '../FeedbackChart';
import './FeedbackDashboard.scss';

/** Props for FeedbackDashboard. */
export interface FeedbackDashboardProps {
  /** Usually the result of `useFeedback()`. */
  feedback: FeedbackState;
}

/**
 * The Feedback dashboard: headline numbers, responses per day, a chart per rating or
 * multiple-choice question, and the written answers, newest first.
 */
export const FeedbackDashboard = ({ feedback }: FeedbackDashboardProps) => {
  const responsesId = useId();

  if (feedback.status === 'loading') {
    return (
      <p className="feedback-dashboard-message" role="status">
        Loading feedback…
      </p>
    );
  }

  if (feedback.status === 'error') {
    return (
      <div className="feedback-dashboard-message" role="alert">
        <p>Couldn’t load feedback. {feedback.message}</p>
        <Button onClick={feedback.retry}>Try again</Button>
      </div>
    );
  }

  const { dashboard, responseRows, pagination, setPage } = feedback;

  if (dashboard.total === 0) {
    return (
      <p className="feedback-dashboard-message">
        No feedback yet. Responses to the feedback form show up here.
      </p>
    );
  }

  return (
    <div className="feedback-dashboard">
      <ul className="feedback-dashboard-stats" aria-label="Feedback at a glance">
        {dashboard.stats.map((stat) => (
          <li key={stat.label} className="feedback-dashboard-stat">
            <span className="feedback-dashboard-stat-label">{stat.label}</span>
            <span className="feedback-dashboard-stat-value">{stat.value}</span>
            {stat.unit && <span className="feedback-dashboard-stat-unit">{stat.unit}</span>}
          </li>
        ))}
      </ul>

      {dashboard.perDay && (
        <FeedbackChart
          title={`Responses per day, last ${PER_DAY_DAYS} days`}
          type="column"
          barLabel="Day"
          bars={dashboard.perDay}
        />
      )}

      {dashboard.breakdowns.length > 0 && (
        <div className="feedback-dashboard-charts">
          {dashboard.breakdowns.map((breakdown, i) => (
            <FeedbackChart
              key={`${i}-${breakdown.question}`}
              title={breakdown.question}
              type={breakdown.kind === 'rating' ? 'column' : 'bar'}
              barLabel="Answer"
              bars={breakdown.bars}
            />
          ))}
        </div>
      )}

      {dashboard.responses.rows.length > 0 && (
        <div className="feedback-dashboard-responses">
          <h3 id={responsesId} className="feedback-dashboard-heading">
            Written responses
          </h3>
          {/* Focusable so keyboard users can scroll a table wider than the page. */}
          <div
            className="feedback-dashboard-table-scroll"
            role="region"
            aria-labelledby={responsesId}
            tabIndex={0}
          >
            <table className="feedback-dashboard-table">
              <thead>
                <tr>
                  {dashboard.responses.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {responseRows.map((row, i) => (
                  <tr key={`${pagination.page}-${i}`}>
                    {row.map((cell, j) => (
                      <td key={`${j}-${dashboard.responses.columns[j]}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager label="Written response pages" {...pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};
