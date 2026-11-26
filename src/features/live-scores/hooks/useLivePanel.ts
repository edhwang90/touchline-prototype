import { toCrest, useFollow, useFollowTargets, type FollowTarget } from '@/features/following';
import { useUiStore } from '@/store';
import type {
  LivePanelData,
  Match,
  MatchGroup,
  MatchSide,
  PanelMatch,
  PanelSide,
  PanelUpdate,
  ResultMatch,
  ScoreChange,
} from '../types/liveScores.types';
import { useLiveMatches, usePinMatch } from './useLiveMatches';

/** Most fixtures in Next up, and most matches in Results. */
export const PANEL_LIST_LIMIT = 3;

/** Element id of a live match in the panel, for the GOAL alert's "View match" to jump to. */
export const matchAnchorId = (matchId: string) => `match-${matchId}`;

const isLive = (m: Match) => m.status === 'live' || m.status === 'half_time';

const outcomeOf = (m: PanelMatch): ResultMatch['outcome'] => {
  if (m.home.followed === m.away.followed) return null;
  const [mine, theirs] = m.home.followed
    ? [m.home.score ?? 0, m.away.score ?? 0]
    : [m.away.score ?? 0, m.home.score ?? 0];
  return mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
};

/** Says what a score change did, from the scorer's side: "Liverpool take the lead". */
const summarise = (
  match: PanelMatch,
  change: ScoreChange,
): Pick<PanelUpdate, 'scorer' | 'summary'> => {
  const home = match.home.score ?? 0;
  const away = match.away.score ?? 0;
  const scorer = home > change.before.home ? 'home' : away > change.before.away ? 'away' : null;
  if (!scorer) return { scorer, summary: `Score corrected to ${home}–${away}` };

  const sign = scorer === 'home' ? 1 : -1;
  const leadBefore = sign * (change.before.home - change.before.away);
  const leadNow = sign * (home - away);
  const team = match[scorer].name;
  // shortcut: "retake the lead" needs to know who scored the earlier goals; add per-goal sides to matches for it.
  const summary =
    leadNow === 0
      ? `${team} equalise`
      : leadNow < 0
        ? `${team} pull one back`
        : leadBefore === 0
          ? `${team} take the lead`
          : `${team} extend the lead`;
  return { scorer, summary };
};

/**
 * Sorts matches into what the live panel shows. Pure, so it's tested without React.
 * "Following" means a followed club plays, or it's in a followed league.
 * Next up and Results only list followed clubs' matches.
 * A goal in a pinned or followed match becomes the GOAL alert; other score changes are only announced.
 */
export const buildLivePanel = (
  matches: Match[],
  targets: FollowTarget[],
  now: Date,
  change: ScoreChange | null = null,
): LivePanelData => {
  const byName = new Map(targets.map((t) => [t.name, t]));
  const followed = (name: string, kind: FollowTarget['kind']) => {
    const target = byName.get(name);
    return target?.kind === kind && target.followedAt !== null;
  };

  const toSide = (side: MatchSide): PanelSide => {
    const target = byName.get(side.name);
    return {
      ...side,
      followed: followed(side.name, 'club'),
      crest: {
        code: side.code,
        kind: 'club',
        tone: target?.kind === 'club' ? target.crestTone : 'neutral',
      },
    };
  };

  const panel = matches.map((m): PanelMatch => {
    const home = toSide(m.home);
    const away = toSide(m.away);
    return {
      ...m,
      home,
      away,
      clock: m.status === 'half_time' ? 'HT' : `${m.minute ?? 0}′`,
      involvesFollowed: home.followed || away.followed,
    };
  });

  const group = (list: PanelMatch[]): MatchGroup[] =>
    [...new Set(list.map((m) => m.competition))]
      .map((competition) => {
        const target = byName.get(competition);
        const isFollowed = followed(competition, 'league');
        return {
          competition,
          crest: target
            ? toCrest(target)
            : {
                code: competition.slice(0, 2).toUpperCase(),
                kind: 'league' as const,
                tone: 'neutral' as const,
              },
          followed: isFollowed,
          followId: target && !isFollowed ? target.id : null,
          matches: list.filter((m) => m.competition === competition),
        };
      })
      // Followed leagues first, in follow order. Array sort is stable, so the rest keep their order.
      .sort((a, b) => {
        if (a.followed !== b.followed) return a.followed ? -1 : 1;
        const followedAt = (g: MatchGroup) => byName.get(g.competition)?.followedAt ?? '';
        return followedAt(a).localeCompare(followedAt(b));
      });

  const live = panel.filter(isLive);
  const pinned = live.filter((m) => m.pinned);
  const unpinnedFollowing = live.filter(
    (m) => !m.pinned && (m.involvesFollowed || followed(m.competition, 'league')),
  );
  const byKickoff = (a: PanelMatch, b: PanelMatch) => a.kickoffAt.localeCompare(b.kickoffAt);

  const changed = change && live.find((m) => m.id === change.matchId);
  let update: PanelUpdate | null = null;
  if (change && changed) {
    const { scorer, summary } = summarise(changed, change);
    const inFollowing = changed.pinned || unpinnedFollowing.includes(changed);
    update = {
      match: changed,
      scorer,
      summary,
      alert: scorer !== null && inFollowing,
      receivedAt: change.receivedAt,
    };
  }

  return {
    pinned,
    followingGroups: group(unpinnedFollowing),
    followingCount: pinned.length + unpinnedFollowing.length,
    allGroups: group(live),
    allCount: live.length,
    nextUp: panel
      .filter((m) => m.status === 'scheduled' && m.involvesFollowed && new Date(m.kickoffAt) >= now)
      .sort(byKickoff)
      .slice(0, PANEL_LIST_LIMIT),
    results: panel
      .filter((m) => m.status === 'finished' && m.involvesFollowed)
      .sort(byKickoff)
      .slice(-PANEL_LIST_LIMIT)
      .map((m) => ({ ...m, outcome: outcomeOf(m) })),
    update,
  };
};

/**
 * Everything the live panel needs: its matches, the latest score update, the selected tab,
 * pinning and following a league.
 */
export const useLivePanel = () => {
  const live = useLiveMatches();
  const { targets } = useFollowTargets();
  const pin = usePinMatch();
  const follow = useFollow();
  const tab = useUiStore((state) => state.liveTab);
  const setTab = useUiStore((state) => state.setLiveTab);
  const now = new Date();

  return {
    status: live.status,
    retry: live.retry,
    today: now.toISOString(),
    data: buildLivePanel(live.matches, targets, now, live.scoreChange),
    dismissUpdate: live.dismissScoreChange,
    tab,
    setTab,
    togglePin: (match: PanelMatch) => pin.mutate({ id: match.id, pinned: !match.pinned }),
    followLeague: (id: string) => follow.mutate(id),
  };
};

/** What `useLivePanel` returns. */
export type LivePanelState = ReturnType<typeof useLivePanel>;
