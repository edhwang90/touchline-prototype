import { useId } from 'react';
import { Button, Tabs } from '@/components/ui';
import type { FixturesScope } from '@/store';
import { formatKickoff, formatStoryDate } from '@/utils';
import { FIXTURES_SHOWN, type FixturesList, type FixturesState } from '../../hooks/useFixtures';
import type { FixtureSide, ResultSide } from '../../types/liveScores.types';
import './FixturesPanel.scss';

/** Props for FixturesPanel. */
export interface FixturesPanelProps {
  /** Usually the result of `useFixtures()`. */
  fixtures: FixturesState;
}

const OUTCOME_WORDS = { W: 'won', D: 'drew', L: 'lost' } as const;

const Team = ({ side }: { side: FixtureSide }) => (
  <span className={side.followed ? 'fixtures-panel-followed' : 'fixtures-panel-team'}>
    {side.name}
  </span>
);

const ResultLine = ({ side }: { side: ResultSide }) => (
  <>
    <Team side={side} />
    <span className="fixtures-panel-score">{side.score}</span>
    <span
      className={`fixtures-panel-outcome fixtures-panel-outcome-${side.outcome.toLowerCase()}`}
      aria-label={`${side.name} ${OUTCOME_WORDS[side.outcome]}`}
    >
      {side.outcome}
    </span>
  </>
);

/** Show more and Show less for a list longer than FIXTURES_SHOWN. */
const MoreButton = ({
  fixtures,
  list,
  total,
}: {
  fixtures: FixturesState;
  list: FixturesList;
  total: number;
}) => {
  if (total <= FIXTURES_SHOWN) return null;
  const expanded = fixtures.expanded[list];
  return (
    <Button
      className="fixtures-panel-more"
      aria-expanded={expanded}
      onClick={() => fixtures.toggleExpanded(list)}
    >
      {expanded ? 'Show less' : `Show ${total - FIXTURES_SHOWN} more`}
    </Button>
  );
};

const Lists = ({ fixtures }: FixturesPanelProps) => {
  const { data, timeZone } = fixtures;
  const now = new Date(fixtures.today);
  const shown = <T,>(list: T[], open: boolean) => (open ? list : list.slice(0, FIXTURES_SHOWN));

  return (
    <>
      {data.caption && <p className="fixtures-panel-caption">{data.caption}</p>}

      {data.upcoming.length === 0 && data.results.length === 0 && (
        <p className="fixtures-panel-hint">No matches to show.</p>
      )}

      {data.upcoming.length > 0 && (
        <section className="fixtures-panel-section" aria-labelledby="fixtures-panel-upcoming">
          <h3 id="fixtures-panel-upcoming" className="fixtures-panel-label">
            Upcoming
          </h3>
          <ul className="fixtures-panel-upcoming">
            {shown(data.upcoming, fixtures.expanded.upcoming).map((match) => {
              const k = formatKickoff(match.kickoffAt, now, timeZone);
              return (
                <li key={match.id} className="fixtures-panel-card">
                  <span className="fixtures-panel-tile" aria-hidden="true">
                    <span className="fixtures-panel-tile-weekday">{k.weekday}</span>
                    <span className="fixtures-panel-tile-day">{k.day}</span>
                    <span className="fixtures-panel-tile-month">{k.month}</span>
                  </span>
                  <span className="fixtures-panel-body">
                    <span className="fixtures-panel-teams">
                      <Team side={match.home} /> v <Team side={match.away} />
                    </span>
                    <span className="fixtures-panel-meta">
                      {[match.competition, match.round, match.venue].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="fixtures-panel-kickoff" aria-hidden="true">
                    <time className="fixtures-panel-time" dateTime={match.kickoffAt}>
                      {k.time}
                    </time>
                    <span className="fixtures-panel-when">{match.when}</span>
                  </span>
                  <span className="visually-hidden">
                    {k.weekday} {k.day} {k.month}, kick-off {k.time}, {match.when}
                  </span>
                </li>
              );
            })}
          </ul>
          <MoreButton fixtures={fixtures} list="upcoming" total={data.upcoming.length} />
        </section>
      )}

      {data.results.length > 0 && (
        <section className="fixtures-panel-section" aria-labelledby="fixtures-panel-results">
          <h3 id="fixtures-panel-results" className="fixtures-panel-label">
            Results
          </h3>
          <ul className="fixtures-panel-results">
            {shown(data.results, fixtures.expanded.results).map((match) => {
              const k = formatKickoff(match.kickoffAt, now, timeZone);
              return (
                <li key={match.id} className="fixtures-panel-result">
                  <span className="fixtures-panel-result-date">
                    <span>
                      {k.weekday} {k.day}
                    </span>
                    <span>{k.month}</span>
                  </span>
                  <span className="fixtures-panel-body">
                    <span className="fixtures-panel-score-grid">
                      <ResultLine side={match.home} />
                      <ResultLine side={match.away} />
                    </span>
                    <span className="fixtures-panel-meta fixtures-panel-meta-small">
                      {match.competition} · {match.round}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <MoreButton fixtures={fixtures} list="results" total={data.results.length} />
        </section>
      )}
    </>
  );
};

/**
 * Fixtures on Home: upcoming matches and results for what the Following rail shows. With a
 * followed league in play, Following and Everything pick between matches with a club you follow
 * and every match.
 */
export const FixturesPanel = ({ fixtures }: FixturesPanelProps) => {
  const headingId = useId();
  const { data } = fixtures;

  return (
    <aside className="fixtures-panel" aria-labelledby={headingId}>
      <div className="fixtures-panel-head">
        <h2 id={headingId} className="fixtures-panel-title">
          Fixtures
        </h2>
        <span className="fixtures-panel-date">
          {formatStoryDate(fixtures.today, fixtures.timeZone).day}
        </span>
      </div>

      {fixtures.status === 'loading' && <p className="fixtures-panel-hint">Loading matches…</p>}

      {fixtures.status === 'error' && (
        <div className="fixtures-panel-error" role="alert">
          <p>Couldn’t load matches.</p>
          <Button onClick={fixtures.retry}>Try again</Button>
        </div>
      )}

      {fixtures.status === 'ready' &&
        (data.canPickScope ? (
          <Tabs<FixturesScope>
            label="Which matches"
            value={data.scope}
            onChange={fixtures.setScope}
            tabs={[
              { value: 'following', label: 'Following', count: data.counts.following },
              { value: 'everything', label: 'Everything', count: data.counts.everything },
            ]}
          >
            <Lists fixtures={fixtures} />
          </Tabs>
        ) : (
          <Lists fixtures={fixtures} />
        ))}
    </aside>
  );
};
