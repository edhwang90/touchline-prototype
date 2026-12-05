// Reads a club's squad from API-Football's players/squads endpoint. The free plan allows 100
// requests a day and 10 a minute, so ingest-feeds reads one club per run, the stalest first.

/** One player in a squad, named the way API-Football names him ("R. Araújo", "Endrick"). */
export interface SquadPlayer {
  id: number;
  name: string;
}

/** A squad request's outcome: the players, or why API-Football refused. */
export type SquadResult =
  { players: SquadPlayer[]; error: null } | { players: null; error: string };

/** How long a club's squad stays fresh before ingest-feeds reads it again. */
export const SQUAD_MAX_AGE_MS = 48 * 60 * 60 * 1000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Narrows a players/squads response body. API-Football answers HTTP 200 even when it refuses, with
 * `errors` as a non-empty array or object, such as `{"requests": "You have reached the request
 * limit for the day"}`. An entry with no numeric id or no name is dropped, and a player listed
 * twice is kept once. An empty `response` is a squad with no players.
 */
export const parseSquad = (body: unknown): SquadResult => {
  if (!isRecord(body)) return { players: null, error: 'API-Football: not a JSON object' };
  const { errors, response } = body;
  const failures: unknown[] = Array.isArray(errors)
    ? errors
    : isRecord(errors)
      ? Object.entries(errors).map(([key, value]) => `${key}: ${String(value)}`)
      : [];
  if (failures.length > 0) {
    const text = failures.map((f) => (typeof f === 'string' ? f : JSON.stringify(f)));
    return { players: null, error: `API-Football: ${text.join('; ')}` };
  }
  if (!Array.isArray(response)) return { players: null, error: 'API-Football: no response list' };

  const byId = new Map<number, SquadPlayer>();
  for (const team of response) {
    const players: unknown = isRecord(team) ? team.players : null;
    if (!Array.isArray(players)) continue;
    for (const player of players) {
      if (!isRecord(player)) continue;
      const { id, name } = player;
      if (typeof id === 'number' && typeof name === 'string' && name.trim()) {
        byId.set(id, { id, name: name.trim() });
      }
    }
  }
  return { players: [...byId.values()], error: null };
};

/** Reads one team's squad. Network errors and non-2xx answers come back as the error. */
export const fetchSquad = async (teamId: number, apiKey: string): Promise<SquadResult> => {
  try {
    const res = await fetch(`https://v3.football.api-sports.io/players/squads?team=${teamId}`, {
      headers: { 'x-apisports-key': apiKey },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      await res.body?.cancel();
      return { players: null, error: `API-Football answered HTTP ${res.status}` };
    }
    return parseSquad(await res.json());
  } catch (e) {
    return { players: null, error: e instanceof Error ? e.message : String(e) };
  }
};
