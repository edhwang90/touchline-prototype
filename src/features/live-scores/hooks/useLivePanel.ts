import { useState } from 'react';
import { toCrest, useFollow, useFollowTargets, type FollowTarget } from '@/features/following';
import { type LiveTab, useUiStore } from '@/store';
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

/** Matches Next up and Results show before Show more. */
export const PANEL_LIST_LIMIT = 3;

/** How far Next up looks ahead and Results looks back, on both tabs: a week and a half. */
const PANEL_WINDOW_MS = 10.5 * 24 * 60 * 60 * 1000;

/** Element id of a live match in the panel, for the GOAL alert's "View match" to jump to. */
export const matchAnchorId = (matchId: string) => `match-${matchId}`;

/**
 * Google results for the match, which the match's name links to in a new tab. `detail`
 * narrows the search to one meeting of the two clubs: a result's score, or a fixture's date.
 */
export const matchSearchUrl = (
  { home, away }: Pick<PanelMatch, 'home' | 'away'>,
  detail?: string,
) =>
  `https://www.google.com/search?${new URLSearchParams({
    q: [`${home.name} vs ${away.name}`, detail].filter(Boolean).join(' '),
  })}`;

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
 * Followed Clubs lists followed clubs' matches. All matches lists those and every match in a
 * followed league. On each tab, the pinned matches it lists show as cards on top.
 * A goal in a pinned or followed club's match becomes the GOAL alert on the tabs that list it;
 * other score changes are only announced.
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

  const toSide = (side: MatchSide): PanelSide => ({
    ...side,
    followed: followed(side.name, 'club'),
    crest: { code: side.code, kind: 'club' },
  });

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
            : { code: competition.slice(0, 2).toUpperCase(), kind: 'league' as const },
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

  // What each tab lists, pinned or not, live or not.
  const onTab: Record<LiveTab, (m: PanelMatch) => boolean> = {
    following: (m) => m.involvesFollowed,
    all: (m) => m.involvesFollowed || followed(m.competition, 'league'),
  };
  const byTab = <T extends PanelMatch>(list: T[]): Record<LiveTab, T[]> => ({
    following: list.filter(onTab.following),
    all: list.filter(onTab.all),
  });
  const live = panel.filter(isLive);
  const unpinned = live.filter((m) => !m.pinned);
  const byKickoff = (a: PanelMatch, b: PanelMatch) => a.kickoffAt.localeCompare(b.kickoffAt);
  // Milliseconds from now to kick-off: negative once it has kicked off.
  const kickoffIn = (m: PanelMatch) => new Date(m.kickoffAt).getTime() - now.getTime();

  const changed = change && live.find((m) => m.id === change.matchId);
  let update: PanelUpdate | null = null;
  if (change && changed) {
    const { scorer, summary } = summarise(changed, change);
    const alerts = scorer !== null && (changed.pinned || changed.involvesFollowed);
    update = {
      match: changed,
      scorer,
      summary,
      alert: { following: alerts && onTab.following(changed), all: alerts && onTab.all(changed) },
      receivedAt: change.receivedAt,
    };
  }

  return {
    pinned: byTab(live.filter((m) => m.pinned)),
    followingGroups: group(unpinned.filter(onTab.following)),
    followingCount: live.filter(onTab.following).length,
    allGroups: group(unpinned.filter(onTab.all)),
    nextUp: byTab(
      panel
        .filter(
          (m) => m.status === 'scheduled' && kickoffIn(m) >= 0 && kickoffIn(m) <= PANEL_WINDOW_MS,
        )
        .sort(byKickoff),
    ),
    results: byTab(
      panel
        .filter((m) => m.status === 'finished' && kickoffIn(m) >= -PANEL_WINDOW_MS)
        .sort((a, b) => byKickoff(b, a))
        .map((m) => ({ ...m, outcome: outcomeOf(m) })),
    ),
    update,
  };
};

/** The two lists that show PANEL_LIST_LIMIT matches before Show more. */
export type PanelList = 'nextUp' | 'results';

/**
 * Everything the live panel needs: its matches, the latest score update, the selected tab,
 * which lists Show more has opened, pinning and following a league.
 */
export const useLivePanel = () => {
  const live = useLiveMatches();
  const { targets, status: targetsStatus } = useFollowTargets();
  const pin = usePinMatch();
  const follow = useFollow();
  const chosenTab = useUiStore((state) => state.liveTab);
  const setTab = useUiStore((state) => state.setLiveTab);
  const followsAClub = targets.some((t) => t.kind === 'club' && t.followedAt !== null);
  // Until the user picks a tab, open on All matches when no club is followed.
  const tab: LiveTab =
    chosenTab ?? (followsAClub || targetsStatus === 'loading' ? 'following' : 'all');
  const [expanded, setExpanded] = useState<Record<PanelList, boolean>>({
    nextUp: false,
    results: false,
  });
  const now = new Date();

  return {
    status: live.status,
    retry: live.retry,
    today: now.toISOString(),
    data: buildLivePanel(live.matches, targets, now, live.scoreChange),
    dismissUpdate: live.dismissScoreChange,
    tab,
    setTab,
    expanded,
    toggleExpanded: (list: PanelList) => setExpanded({ ...expanded, [list]: !expanded[list] }),
    togglePin: (match: PanelMatch) => pin.mutate({ id: match.id, pinned: !match.pinned }),
    followLeague: (id: string) => follow.mutate(id),
  };
};

/** What `useLivePanel` returns. */
export type LivePanelState = ReturnType<typeof useLivePanel>;
