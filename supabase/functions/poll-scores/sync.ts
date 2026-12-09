// Turns football-data.org matches into matches rows. Pure: index.ts does the fetching and writing.
import { ALIASES } from '../ingest-feeds/aliases.ts';

/** The catalog's competitions by football-data.org competition code, named as in follow_targets. */
export const COMPETITIONS: Record<string, string> = {
  PL: 'Premier League',
  PD: 'La Liga',
  SA: 'Serie A',
  BL1: 'Bundesliga',
  FL1: 'Ligue 1',
  CL: 'Champions League',
};

/** A team as football-data.org names it. */
export interface ApiTeam {
  /** The full name, e.g. "FC Bayern München". */
  name: string;
  /** The everyday name, e.g. "Bayern". */
  shortName: string | null;
  /** The three-letter code, e.g. "FCB". */
  tla?: string | null;
}

/** A match, as poll-scores needs it from football-data.org's match lists. */
export interface ApiMatch {
  id: number;
  /** The competition's code, e.g. "PL". Null when the response leaves it out. */
  competitionCode: string | null;
  /** Kick-off, ISO in UTC. */
  utcDate: string;
  /** e.g. "TIMED", "IN_PLAY", "FINISHED". */
  status: string;
  /** e.g. "REGULAR_SEASON", "LEAGUE_STAGE", "LAST_16". */
  stage: string;
  matchday: number | null;
  /** The minute played, while a match is on. */
  minute: number | null;
  venue: string | null;
  home: ApiTeam;
  away: ApiTeam;
  /** The score so far, or the final score. */
  homeGoals: number | null;
  awayGoals: number | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null;
const count = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const team = (value: unknown): ApiTeam | null => {
  if (!isRecord(value)) return null;
  const name = text(value.name);
  return name ? { name, shortName: text(value.shortName), tla: text(value.tla) } : null;
};

/**
 * Reads a /competitions/{code}/matches or /matches response body. Skips any match missing an id,
 * date, status, stage or team (the draw can list a knockout tie before its teams are known).
 */
export const parseMatches = (body: unknown): ApiMatch[] => {
  if (!isRecord(body) || !Array.isArray(body.matches)) {
    throw new Error('football-data.org answered with no matches list.');
  }
  return body.matches.flatMap((item): ApiMatch[] => {
    if (!isRecord(item)) return [];
    const utcDate = text(item.utcDate);
    const status = text(item.status);
    const stage = text(item.stage);
    const home = team(item.homeTeam);
    const away = team(item.awayTeam);
    if (typeof item.id !== 'number' || !utcDate || !status || !stage || !home || !away) return [];
    const fullTime =
      isRecord(item.score) && isRecord(item.score.fullTime) ? item.score.fullTime : {};
    return [
      {
        id: item.id,
        competitionCode: isRecord(item.competition) ? text(item.competition.code) : null,
        utcDate,
        status,
        stage,
        matchday: count(item.matchday),
        minute: count(item.minute),
        venue: text(item.venue),
        home,
        away,
        homeGoals: count(fullTime.home),
        awayGoals: count(fullTime.away),
      },
    ];
  });
};

type MatchStatus = 'scheduled' | 'live' | 'half_time' | 'finished';

// football-data.org's statuses. Postponed, suspended and cancelled matches are taken off.
const STATUSES: Record<string, MatchStatus | 'off'> = {
  SCHEDULED: 'scheduled',
  TIMED: 'scheduled',
  IN_PLAY: 'live',
  LIVE: 'live',
  PAUSED: 'half_time',
  FINISHED: 'finished',
  AWARDED: 'finished',
  POSTPONED: 'off',
  SUSPENDED: 'off',
  CANCELLED: 'off',
};

const STAGES: Record<string, string> = {
  LEAGUE_STAGE: 'League phase',
  PLAYOFFS: 'Knockout play-offs',
  LAST_16: 'Round of 16',
  QUARTER_FINALS: 'Quarter-finals',
  SEMI_FINALS: 'Semi-finals',
  FINAL: 'Final',
};

/** A round as the live panel shows it: a league's "Matchday 14", the Champions League's "League phase". */
export const toRound = (stage: string, matchday: number | null): string => {
  if (stage === 'REGULAR_SEASON' && matchday !== null) return `Matchday ${matchday}`;
  const named = STAGES[stage];
  if (named) return named;
  const words = stage.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// football-data.org's names for catalog clubs that neither its full name, its short name, the
// catalog name nor an alias matches.
const API_NAMES: Record<string, string> = {
  'Angers SCO': 'Angers',
  'Brighton & Hove Albion FC': 'Brighton',
  'Olympique Lyonnais': 'Lyon',
  'PAE AEK': 'AEK Athens',
  'Real Racing Club de Santander': 'Racing Santander',
  'Stade Rennais FC 1901': 'Rennes',
};

// Club-type words that one name has and the other leaves out: "1. FC Köln" is "Köln".
const GENERIC = new Set(
  'ac afc as ca cd cf fc fk fsv kv ogc rc sc sd sk ss ssc sv tsg ud us vfb vfl'.split(' '),
);
const FOLDS: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd', ı: 'i' };

/** A team name reduced for comparing: no accents, case, punctuation, numbers or club-type words. */
export const teamKey = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[øæœßłđı]/g, (c) => FOLDS[c] ?? c)
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '' && !GENERIC.has(word) && !/^\d+$/.test(word))
    .join(' ');

/**
 * Builds the lookup from a football-data.org team to the catalog club it is: by API_NAMES, then
 * its full name, then its short name, each against the club's name and its ingest-feeds aliases.
 * Null for a team outside the catalog. A key two clubs share names neither.
 */
export const createTeamMatcher = (clubs: string[]): ((team: ApiTeam) => string | null) => {
  const byKey = new Map<string, string | null>();
  const add = (name: string, club: string) => {
    const key = teamKey(name);
    if (key === '') return;
    const known = byKey.get(key);
    byKey.set(key, known === undefined || known === club ? club : null);
  };
  for (const club of clubs) {
    add(club, club);
    for (const alias of ALIASES[club] ?? []) add(alias, club);
  }
  const inCatalog = new Set(clubs);
  const lookUp = (name: string | null) => (name ? (byKey.get(teamKey(name)) ?? null) : null);
  return ({ name, shortName }) => {
    const named = API_NAMES[name];
    if (named && inCatalog.has(named)) return named;
    return lookUp(name) ?? lookUp(shortName);
  };
};

/** A `matches` row, ready to upsert on `football_data_id`. */
export interface MatchRow {
  football_data_id: number;
  competition: string;
  round: string;
  venue: string | null;
  kickoff_at: string;
  status: MatchStatus;
  /** The minute played while a match is on, null otherwise. */
  minute: number | null;
  home_team: string;
  away_team: string;
  home_code: string | null;
  away_code: string | null;
  home_score: number | null;
  away_score: number | null;
  /** The minute of each goal, as poll-scores saw it (see `withGoals`). */
  goal_minutes: number[];
  /** e.g. "61′ Goal · Real Madrid". */
  last_event: string | null;
}

// shortcut: guesses the minute from kick-off, allowing 15 minutes for half time, when
// football-data.org sends none. Drop it once live runs show the free tier always sends a minute.
const guessMinute = (kickoffAt: string, now: Date): number => {
  const played = Math.floor((now.getTime() - Date.parse(kickoffAt)) / 60_000);
  return Math.max(1, played > 60 ? played - 15 : Math.min(played, 45));
};

/** One competition's matches as rows, the matches to take off, and teams outside the catalog. */
export interface CompetitionRows {
  rows: MatchRow[];
  /** football-data.org ids of postponed, suspended or cancelled matches. */
  off: number[];
  /** Team names written as football-data.org gives them, since no catalog club matched. */
  unmatched: string[];
  /** Matches skipped for a status this file doesn't know. */
  unknownStatus: string[];
}

/**
 * Turns one competition's matches into rows. Teams take their catalog name when they're in the
 * catalog, so the live panel can tell which clubs the user follows; any other team keeps its short
 * name. A match has a score from kick-off, and a minute while it's on. Goals come from `withGoals`.
 */
export const toMatchRows = (
  matches: ApiMatch[],
  competition: string,
  matchTeam: (team: ApiTeam) => string | null,
  now: Date,
): CompetitionRows => {
  const result: CompetitionRows = { rows: [], off: [], unmatched: [], unknownStatus: [] };
  const name = (team: ApiTeam) => {
    const club = matchTeam(team);
    if (club === null) result.unmatched.push(team.name);
    return club ?? team.shortName ?? team.name;
  };
  for (const m of matches) {
    const status = STATUSES[m.status];
    if (status === undefined) {
      result.unknownStatus.push(m.status);
      continue;
    }
    if (status === 'off') {
      result.off.push(m.id);
      continue;
    }
    const kickoffAt = new Date(m.utcDate).toISOString();
    const on = status === 'live' || status === 'half_time';
    const started = status !== 'scheduled';
    result.rows.push({
      football_data_id: m.id,
      competition,
      round: toRound(m.stage, m.matchday),
      venue: m.venue,
      kickoff_at: kickoffAt,
      status,
      minute: on ? (m.minute ?? guessMinute(kickoffAt, now)) : null,
      home_team: name(m.home),
      away_team: name(m.away),
      home_code: m.home.tla ?? null,
      away_code: m.away.tla ?? null,
      home_score: started ? m.homeGoals : null,
      away_score: started ? m.awayGoals : null,
      goal_minutes: [],
      last_event: null,
    });
  }
  return result;
};

/**
 * Fills each row's goal minutes and latest event from what's stored, since football-data.org's
 * match lists give no goals. Each point the score rose by since the last run is a goal at the
 * minute this run saw, so a rerun adds nothing twice. A finished or corrected score keeps the
 * stored goals, at most one per point.
 */
export const withGoals = (rows: MatchRow[], stored: Record<string, unknown>[]): MatchRow[] => {
  const byId = new Map(stored.map((row) => [Number(row.football_data_id), row]));
  return rows.map((row) => {
    const old = byId.get(row.football_data_id);
    const minutes: number[] = Array.isArray(old?.goal_minutes) ? old.goal_minutes.map(Number) : [];
    const home = row.home_score ?? 0;
    const away = row.away_score ?? 0;
    const scored = home + away - minutes.length;
    if (row.minute === null || scored <= 0) {
      const event = typeof old?.last_event === 'string' ? old.last_event : null;
      return {
        ...row,
        goal_minutes: minutes.slice(0, home + away),
        last_event: home + away > 0 ? event : null,
      };
    }
    const scorer = home > Number(old?.home_score ?? 0) ? row.home_team : row.away_team;
    return {
      ...row,
      goal_minutes: [...minutes, ...Array<number>(scored).fill(row.minute)],
      last_event: `${row.minute}′ Goal · ${scorer}`,
    };
  });
};

// How far a match has got. Live and half time are level: a second half follows half time.
const PROGRESS: Record<MatchStatus, number> = { scheduled: 0, live: 1, half_time: 1, finished: 2 };

/**
 * Drops rows that would move a match backwards: a started match back to not started, or a finished
 * one back to live. football-data.org sometimes answers with a snapshot hours old (on 9 December,
 * every match not started, mid-evening), and writing it would hide live matches, wipe their goal
 * minutes, and replay every goal once the next fresh answer came.
 */
export const withoutRegressions = (
  rows: MatchRow[],
  stored: Record<string, unknown>[],
): MatchRow[] => {
  const progressOf = new Map(
    stored.map((row) => [Number(row.football_data_id), PROGRESS[row.status as MatchStatus]]),
  );
  return rows.filter((row) => {
    const before = progressOf.get(row.football_data_id);
    return before === undefined || PROGRESS[row.status] >= before;
  });
};

/**
 * The rows that are new or differ from what's stored, so an unchanged match isn't written again
 * and doesn't reach every open app through Realtime. `stored` holds rows as Postgres returns them.
 */
export const changedRows = (rows: MatchRow[], stored: Record<string, unknown>[]): MatchRow[] => {
  const byId = new Map(stored.map((row) => [Number(row.football_data_id), row]));
  const columns = [
    'competition',
    'round',
    'venue',
    'status',
    'minute',
    'home_team',
    'away_team',
    'home_code',
    'away_code',
    'home_score',
    'away_score',
    'last_event',
  ] as const;
  return rows.filter((row) => {
    const old = byId.get(row.football_data_id);
    if (!old) return true;
    return (
      Date.parse(String(old.kickoff_at)) !== Date.parse(row.kickoff_at) ||
      JSON.stringify(old.goal_minutes ?? []) !== JSON.stringify(row.goal_minutes) ||
      columns.some((column) => (old[column] ?? null) !== row[column])
    );
  });
};
