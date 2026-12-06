import { ExternalLink, Pin } from 'lucide-react';
import { useId } from 'react';
import { ClubCrest } from '@/components/shared/ClubCrest';
import { Button, Tabs } from '@/components/ui';
import type { LiveTab } from '@/store';
import { formatKickoff, formatStoryDate } from '@/utils';
import {
  type LivePanelState,
  matchAnchorId,
  matchSearchUrl,
  PANEL_LIST_LIMIT,
  type PanelList,
} from '../../hooks/useLivePanel';
import type { MatchGroup } from '../../types/liveScores.types';
import { GoalAlert } from '../GoalAlert';
import { LiveMatchCard } from '../LiveMatchCard';
import { LiveMatchRow } from '../LiveMatchRow';
import { PinButton } from '../PinButton';
import './LivePanel.scss';

/** Props for LivePanel. */
export interface LivePanelProps {
  /** Usually the result of `useLivePanel()`. */
  panel: LivePanelState;
}

const GroupHeading = ({ group, suffix }: { group: MatchGroup; suffix: string }) => {
  return (
    <h3 className="live-panel-group-title">
      <ClubCrest {...group.crest} size="sm" />
      {group.competition}
      <span className="live-panel-group-count">· {suffix}</span>
    </h3>
  );
};

/** The selected tab's pinned matches as cards, with the one that just scored highlighted. */
const PinnedCards = ({ panel }: LivePanelProps) => {
  const pinned = panel.data.pinned[panel.tab];
  const { update } = panel.data;
  if (pinned.length === 0) return null;

  return (
    <section className="live-panel-section" aria-labelledby="live-panel-pinned">
      <h3 id="live-panel-pinned" className="live-panel-pinned-title">
        <Pin size={12} aria-hidden="true" fill="currentColor" />
        Pinned · {pinned.length}
      </h3>
      <div className="live-panel-cards">
        {pinned.map((match) => (
          <LiveMatchCard
            key={match.id}
            match={match}
            onTogglePin={() => panel.togglePin(match)}
            scorer={update?.alert[panel.tab] && update.match.id === match.id ? update.scorer : null}
          />
        ))}
      </div>
    </section>
  );
};

const FollowingTab = ({ panel }: LivePanelProps) => {
  const { pinned, followingGroups, followingCount } = panel.data;

  if (followingCount === 0) {
    return <p className="live-panel-hint">None of your clubs are playing right now.</p>;
  }

  return (
    <>
      <p className="live-panel-hint">
        Pinned matches stay on top. Everything else is grouped by league.
      </p>
      <PinnedCards panel={panel} />
      <div className="live-panel-groups">
        {followingGroups.map((group) => (
          <section key={group.competition} aria-label={group.competition}>
            <GroupHeading
              group={group}
              suffix={`${group.matches.length} ${pinned.following.length > 0 ? 'more ' : ''}live`}
            />
            <ul className="live-panel-box">
              {group.matches.map((match) => (
                <LiveMatchRow
                  key={match.id}
                  match={match}
                  onTogglePin={() => panel.togglePin(match)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
};

const AllTab = ({ panel }: LivePanelProps) => {
  if (panel.data.allGroups.length === 0 && panel.data.pinned.all.length === 0) {
    return <p className="live-panel-hint">No matches are on right now.</p>;
  }

  return (
    <>
      <PinnedCards panel={panel} />
      <div className="live-panel-groups">
        {panel.data.allGroups.map((group) => (
          <section key={group.competition} aria-label={group.competition}>
            <div className="live-panel-group-head">
              <GroupHeading group={group} suffix={String(group.matches.length)} />
              {group.followed && <span className="live-panel-following">Following</span>}
              {group.followId && (
                <button
                  type="button"
                  className="live-panel-follow"
                  aria-label={`Follow ${group.competition}`}
                  onClick={() => group.followId && panel.followLeague(group.followId)}
                >
                  + Follow
                </button>
              )}
            </div>
            <ul className="live-panel-box">
              {group.matches.map((match) => (
                <li key={match.id} id={matchAnchorId(match.id)} className="live-panel-all-row">
                  <span className="live-panel-clock">{match.clock}</span>
                  <a
                    className="live-panel-all-teams"
                    href={matchSearchUrl(match)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {[match.home, match.away].map((side) => (
                      <span key={side.name} className="live-panel-all-side">
                        <span
                          className={
                            side.followed
                              ? 'live-panel-all-name live-panel-followed'
                              : 'live-panel-all-name'
                          }
                        >
                          {side.name}
                          {side === match.away && (
                            <ExternalLink
                              className="live-panel-new-tab"
                              size={12}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="live-panel-all-score">{side.score ?? 0}</span>
                      </span>
                    ))}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                  {match.involvesFollowed ? (
                    <span className="live-panel-star" role="img" aria-label="A club you follow">
                      ★
                    </span>
                  ) : (
                    <span className="live-panel-star" />
                  )}
                  <PinButton
                    pinned={match.pinned}
                    matchName={`${match.home.name} v ${match.away.name}`}
                    onClick={() => panel.togglePin(match)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
};

const shown = <T,>(list: T[], open: boolean) => (open ? list : list.slice(0, PANEL_LIST_LIMIT));

/** Show more and Show less for a list longer than PANEL_LIST_LIMIT. */
const MoreButton = ({
  panel,
  list,
  total,
}: LivePanelProps & { list: PanelList; total: number }) => {
  if (total <= PANEL_LIST_LIMIT) return null;
  const expanded = panel.expanded[list];
  return (
    <Button
      className="live-panel-more"
      aria-expanded={expanded}
      onClick={() => panel.toggleExpanded(list)}
    >
      {expanded ? 'Show less' : `Show ${total - PANEL_LIST_LIMIT} more`}
    </Button>
  );
};

const NextUp = ({ panel }: LivePanelProps) => {
  const matches = panel.data.nextUp[panel.tab];
  const now = new Date(panel.today);
  return (
    <section className="live-panel-section" aria-labelledby="live-panel-next">
      <h3 id="live-panel-next" className="live-panel-label">
        Next up
      </h3>
      <ul className="live-panel-next">
        {shown(matches, panel.expanded.nextUp).map((match) => {
          const k = formatKickoff(match.kickoffAt, now);
          return (
            <li key={match.id} className="live-panel-next-item">
              <span className="live-panel-tile" aria-hidden="true">
                <span className="live-panel-tile-weekday">{k.weekday}</span>
                <span className="live-panel-tile-day">{k.day}</span>
                <span className="live-panel-tile-month">{k.month}</span>
              </span>
              <span className="live-panel-next-body">
                <a
                  className="live-panel-next-teams"
                  href={matchSearchUrl(match, `${k.day} ${k.month}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className={match.home.followed ? 'live-panel-followed' : undefined}>
                    {match.home.name}
                  </span>{' '}
                  v{' '}
                  <span className={match.away.followed ? 'live-panel-followed' : undefined}>
                    {match.away.name}
                  </span>
                  <ExternalLink className="live-panel-new-tab" size={14} aria-hidden="true" />
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
                <span className="live-panel-muted">
                  {[match.competition, match.round, match.venue].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="live-panel-next-when" aria-hidden="true">
                <span className="live-panel-next-time">{k.time}</span>
                <span className="live-panel-next-relative">{k.relative}</span>
              </span>
              <span className="visually-hidden">
                {k.weekday} {k.day} {k.month}, kick-off {k.time}, {k.relative}
              </span>
            </li>
          );
        })}
      </ul>
      <MoreButton panel={panel} list="nextUp" total={matches.length} />
    </section>
  );
};

const Results = ({ panel }: LivePanelProps) => {
  const matches = panel.data.results[panel.tab];
  return (
    <section aria-labelledby="live-panel-results">
      <h3 id="live-panel-results" className="live-panel-label">
        Results
      </h3>
      <ul className="live-panel-results">
        {shown(matches, panel.expanded.results).map((match) => (
          <li key={match.id} className="live-panel-result">
            <a
              className="live-panel-result-teams"
              href={matchSearchUrl(match, `${match.home.score ?? 0}-${match.away.score ?? 0}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>
                <span className={match.home.followed ? 'live-panel-followed' : undefined}>
                  {match.home.name}
                </span>{' '}
                v{' '}
                <span className={match.away.followed ? 'live-panel-followed' : undefined}>
                  {match.away.name}
                </span>
              </span>
              <ExternalLink className="live-panel-new-tab" size={12} aria-hidden="true" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
            <span className="live-panel-result-score">
              {match.home.score ?? 0}–{match.away.score ?? 0}
              {match.outcome && (
                <abbr
                  className={`live-panel-outcome live-panel-outcome-${match.outcome.toLowerCase()}`}
                  title={{ W: 'Win', D: 'Draw', L: 'Loss' }[match.outcome]}
                >
                  {match.outcome}
                </abbr>
              )}
            </span>
            <span className="live-panel-muted">
              {match.competition} · {formatStoryDate(match.kickoffAt).day}
            </span>
          </li>
        ))}
      </ul>
      <MoreButton panel={panel} list="results" total={matches.length} />
    </section>
  );
};

/**
 * The live panel on Home: the GOAL alert, pinned matches, matches by league, Next up and Results.
 * Score changes are announced through a polite live region.
 */
export const LivePanel = ({ panel }: LivePanelProps) => {
  const headingId = useId();
  const { data } = panel;
  const { update } = data;

  return (
    <aside className="live-panel" aria-labelledby={headingId}>
      <Tabs<LiveTab>
        label="Which matches"
        value={panel.tab}
        onChange={panel.setTab}
        tabs={[
          { value: 'following', label: 'Followed Clubs' },
          { value: 'all', label: 'All matches' },
        ]}
      >
        <div className="live-panel-head">
          <h2 id={headingId} className="live-panel-label">
            Live now
          </h2>
          <span className="live-panel-date">{formatStoryDate(panel.today).day}</span>
        </div>
        <div role="status" aria-live="polite" aria-atomic="true">
          {/* Only on a tab that lists the match, so View match jumps to it on this tab. */}
          {update?.alert[panel.tab] && (
            <GoalAlert
              update={update}
              now={new Date(panel.today)}
              onDismiss={panel.dismissUpdate}
            />
          )}
          {update && !update.alert[panel.tab] && (
            <span className="visually-hidden">
              {update.match.home.name} {update.match.home.score ?? 0}–{update.match.away.score ?? 0}{' '}
              {update.match.away.name}. {update.summary}.
            </span>
          )}
        </div>

        {panel.status === 'loading' && <p className="live-panel-hint">Loading matches…</p>}

        {panel.status === 'error' && (
          <div className="live-panel-error" role="alert">
            <p>Couldn’t load matches.</p>
            <Button onClick={panel.retry}>Try again</Button>
          </div>
        )}

        {panel.status === 'ready' && (
          <>
            {panel.tab === 'following' ? <FollowingTab panel={panel} /> : <AllTab panel={panel} />}
            {data.nextUp[panel.tab].length > 0 && <NextUp panel={panel} />}
            {data.results[panel.tab].length > 0 && <Results panel={panel} />}
          </>
        )}
      </Tabs>
    </aside>
  );
};
