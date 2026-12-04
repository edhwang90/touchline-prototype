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
}

/** A match, as poll-scores needs it from football-data.org's /competitions/{code}/matches. */
export interface ApiMatch {
  id: number;
  /** Kick-off, ISO in UTC. */
  utcDate: string;
  /** e.g. "TIMED", "IN_PLAY", "FINISHED". */
  status: string;
  /** e.g. "REGULAR_SEASON", "LEAGUE_STAGE", "LAST_16". */
  stage: string;
  matchday: number | null;
  venue: string | null;
  home: ApiTeam;
  away: ApiTeam;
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
  return name ? { name, shortName: text(value.shortName) } : null;
};

/**
 * Reads a /competitions/{code}/matches response body. Skips any match missing an id, date,
 * status, stage or team (the draw can list a knockout tie before its teams are known).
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
        utcDate,
        status,
        stage,
        matchday: count(item.matchday),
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

/** A round as Fixtures shows it: a league's "Matchday 14", the Champions League's "League phase". */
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
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
}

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
 * catalog, so Fixtures can tell which clubs the user follows; any other team keeps its short name.
 * Scores are kept only once a match is finished: there's no live scoring.
 */
export const toMatchRows = (
  matches: ApiMatch[],
  competition: string,
  matchTeam: (team: ApiTeam) => string | null,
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
    const finished = status === 'finished';
    result.rows.push({
      football_data_id: m.id,
      competition,
      round: toRound(m.stage, m.matchday),
      venue: m.venue,
      kickoff_at: new Date(m.utcDate).toISOString(),
      status,
      home_team: name(m.home),
      away_team: name(m.away),
      home_score: finished ? m.homeGoals : null,
      away_score: finished ? m.awayGoals : null,
    });
  }
  return result;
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
    'home_team',
    'away_team',
    'home_score',
    'away_score',
  ] as const;
  return rows.filter((row) => {
    const old = byId.get(row.football_data_id);
    if (!old) return true;
    return (
      Date.parse(String(old.kickoff_at)) !== Date.parse(row.kickoff_at) ||
      columns.some((column) => (old[column] ?? null) !== row[column])
    );
  });
};
