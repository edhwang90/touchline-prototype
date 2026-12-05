// A local check, never deployed (index.ts doesn't import it). Reads the last 14 days' rumor and
// transfer stories, the catalog, club_squads and players over REST with the public key, runs them
// through the same player matching and thread building as index.ts, and prints the threads it
// would write, as if no report existed yet. It writes nothing to the project.
// With no players stored yet, it reads squads straight from API-Football for the clubs with the
// most stories, [clubs] of them (default 10), at most one request every 6.5 seconds to stay under
// the free plan's 10 a minute. Each one counts toward the plan's 100 a day. With SQUADS_CACHE set
// to a file, it saves those players there, and later runs read them from it instead (delete the
// file to read the squads again).
//
//   SUPABASE_URL=… SUPABASE_ANON_KEY=… API_FOOTBALL_KEY=… SQUADS_CACHE=squads.json \
//     deno run --allow-net --allow-env --allow-read --allow-write rumors_dry_run.ts [clubs]
import { createPlayerIndex, type Player } from './players.ts';
import {
  buildReports,
  type DealStage,
  draftKey,
  parseRows,
  threadKey,
  toThreadRows,
} from './rumors.ts';
import { fetchSquad } from './squads.ts';
import { parseTargets } from './tagger.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
const API_FOOTBALL_KEY = Deno.env.get('API_FOOTBALL_KEY');
const SQUADS_CACHE = Deno.env.get('SQUADS_CACHE');
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY.');
const CLUBS = Number(Deno.args[0]) || 10;
const PAGE = 1000;
const REQUEST_GAP_MS = 6_500;
// In order, as the app's DEAL_STAGES lists them.
const STAGES: DealStage[] = ['rumor', 'interest', 'talks', 'fee_agreed', 'signed'];

// Signed-out reads of the shared tables are allowed, so the public key is enough.
const read = async (path: string): Promise<unknown> => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY },
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
};

// PostgREST returns at most 1000 rows a request; `path` must order its rows.
const readAll = async (path: string): Promise<unknown[]> => {
  const rows: unknown[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await read(`${path}&limit=${PAGE}&offset=${offset}`);
    if (!Array.isArray(page)) throw new Error(`${path}: expected rows`);
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
};

const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
const [storyRows, targetRows, squadRows, playerRows] = await Promise.all([
  readAll(
    'stories?select=url,type,headline,club,published_at,source_id&type=in.(rumor,transfer)' +
      `&published_at=gte.${encodeURIComponent(since)}&url=not.is.null&order=id`,
  ),
  read('follow_targets?select=name,kind,detail'),
  readAll('club_squads?select=club,api_football_id,synced_at&order=club'),
  readAll('players?select=id,name,club&order=id'),
]);
const stories = parseRows('stories', storyRows, {
  url: 'string',
  type: 'string',
  headline: 'string',
  club: 'string',
  published_at: 'string',
  source_id: 'string',
});
const targets = parseTargets(targetRows);
const squads = parseRows('club_squads', squadRows, {
  club: 'string',
  api_football_id: 'number',
  synced_at: 'string | null',
});
const PLAYER_COLUMNS = { id: 'number', name: 'string', club: 'string' } as const;
let players: Player[] = parseRows('players', playerRows, PLAYER_COLUMNS);

let playerSource = `stored, ${squads.filter((squad) => squad.synced_at).length} clubs synced`;
const cached = SQUADS_CACHE
  ? await Deno.readTextFile(SQUADS_CACHE).catch((error: unknown) => {
      if (error instanceof Deno.errors.NotFound) return null;
      throw error;
    })
  : null;
if (players.length === 0 && cached !== null) {
  players = parseRows('players', JSON.parse(cached), PLAYER_COLUMNS);
  playerSource = `from ${SQUADS_CACHE}`;
} else if (players.length === 0) {
  if (!API_FOOTBALL_KEY) throw new Error('No players stored yet: set API_FOOTBALL_KEY.');
  const storiesPerClub = Map.groupBy(stories, (story) => story.club);
  const busiest = squads
    .toSorted(
      (a, b) =>
        (storiesPerClub.get(b.club)?.length ?? 0) - (storiesPerClub.get(a.club)?.length ?? 0),
    )
    .slice(0, CLUBS);
  console.log(`No players stored. Reading ${busiest.length} squads from API-Football…`);
  for (const [i, squad] of busiest.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS));
    const result = await fetchSquad(squad.api_football_id, API_FOOTBALL_KEY);
    console.log(`  ${squad.club.padEnd(24)} ${result.error ?? `${result.players.length} players`}`);
    if (result.error !== null) continue;
    players.push(...result.players.map((player) => ({ ...player, club: squad.club })));
  }
  // A player listed by two clubs (a loan) is kept once, like the players table keeps him.
  players = [...new Map(players.map((player) => [player.id, player])).values()];
  playerSource = `from API-Football, ${busiest.map((squad) => squad.club).join(', ')}`;
  if (SQUADS_CACHE) await Deno.writeTextFile(SQUADS_CACHE, JSON.stringify(players));
}

const index = createPlayerIndex(players, targets);
const { drafts, unmatched, ambiguous } = buildReports(stories, index);
const threads = toThreadRows(drafts, index);
const reportsByThread = Map.groupBy(drafts, draftKey);

const share = (n: number) =>
  stories.length ? `${((100 * n) / stories.length).toFixed(0)}%` : '0%';
const byType = Map.groupBy(stories, (story) => story.type);
console.log(
  `\nStories: ${stories.length} since ${since.slice(0, 10)} ` +
    `(rumor ${byType.get('rumor')?.length ?? 0}, transfer ${byType.get('transfer')?.length ?? 0})`,
);
console.log(`Players: ${players.length} (${playerSource})`);
console.log(
  `Matched ${drafts.length} (${share(drafts.length)}), unmatched ${unmatched} (${share(unmatched)}), ` +
    `ambiguous ${ambiguous} (${share(ambiguous)}), threads ${threads.length}`,
);

const day = (iso: string) => iso.slice(0, 10);
console.log('\nAmbiguous: the first name fits several players');
for (const story of stories.filter((story) => index.find(story.headline) === 'ambiguous')) {
  console.log(`    ${day(story.published_at)} ${story.headline}`);
}

console.log('\nThreads, most reports first');
for (const thread of threads.toSorted(
  (a, b) =>
    (reportsByThread.get(threadKey(b))?.length ?? 0) -
    (reportsByThread.get(threadKey(a))?.length ?? 0),
)) {
  const reports = (reportsByThread.get(threadKey(thread)) ?? []).toSorted((a, b) =>
    b.published_at.localeCompare(a.published_at),
  );
  // The stage the app shows: the furthest any report moved the deal.
  const stage: DealStage =
    STAGES.findLast((stage) => reports.some((report) => report.stage === stage)) ?? 'rumor';
  console.log(
    `\n  ${thread.title} | ${thread.club} | ${thread.direction} | ${thread.transfer_window} | ` +
      `${reports.length} report${reports.length === 1 ? '' : 's'} | stage ${stage}`,
  );
  for (const report of reports) {
    console.log(
      `    ${day(report.published_at)} ${`${report.stance}/${report.stage ?? '-'}`.padEnd(22)} ${report.claim}`,
    );
  }
}
