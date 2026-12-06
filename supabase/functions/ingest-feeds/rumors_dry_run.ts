// A local check, never deployed (index.ts doesn't import it). Reads the last 14 days' rumor and
// transfer stories, the catalog, club_squads and players over REST with the public key, runs them
// through the same player matching and thread building as index.ts, and prints the threads it
// would write, as if no report existed yet. It writes nothing to the project.
// With no players stored yet, it reads squads straight from API-Football for the clubs with the
// most stories, [clubs] of them (default 10), at most one request every 6.5 seconds to stay under
// the free plan's 10 a minute. Each one counts toward the plan's 100 a day. With SQUADS_CACHE set
// to a file, it saves those players there, and later runs read them from it instead of the stored
// players while it holds more (delete the file to read the squads again).
// With [articles], it reads that many stories' articles, newest first, and works from those stories
// only, as index.ts does: a story its article shows is news is dropped, and the player is found
// from the article as well as the headline. It lists each story whose player that changes. With
// LEADS_CACHE set to a file, it saves what it read there, and later runs read the articles from it
// (delete the file to read them again).
//
//   SUPABASE_URL=… SUPABASE_ANON_KEY=… API_FOOTBALL_KEY=… SQUADS_CACHE=squads.json LEADS_CACHE=leads.json \
//     deno run --allow-net --allow-env --allow-read --allow-write rumors_dry_run.ts [clubs] [articles]
import { readLeads } from './article.ts';
import { classifyWithLead } from './classify.ts';
import { createPlayerIndex, type Player, type PlayerMatch } from './players.ts';
import {
  buildReports,
  type DealStage,
  GAME_WINDOW_MS,
  draftKey,
  parseRows,
  stanceOf,
  threadKey,
  toThreadRows,
  windowOf,
} from './rumors.ts';
import { fetchSquad } from './squads.ts';
import { parseTargets } from './tagger.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
const API_FOOTBALL_KEY = Deno.env.get('API_FOOTBALL_KEY');
const SQUADS_CACHE = Deno.env.get('SQUADS_CACHE');
const LEADS_CACHE = Deno.env.get('LEADS_CACHE');
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY.');
const CLUBS = Number(Deno.args[0]) || 10;
const ARTICLES = Number(Deno.args[1]) || 0;
const PAGE = 1000;
const REQUEST_GAP_MS = 6_500;
// In order, as the app's DEAL_STAGES lists them.
const STAGES: DealStage[] = ['rumor', 'interest', 'talks', 'fee_agreed', 'signed'];

// A cache file's text, or null when there's no file.
const readCache = (file: string | undefined) =>
  file
    ? Deno.readTextFile(file).catch((error: unknown) => {
        if (error instanceof Deno.errors.NotFound) return null;
        throw error;
      })
    : Promise.resolve(null);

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
const [storyRows, targetRows, squadRows, playerRows, matchRows] = await Promise.all([
  readAll(
    'stories?select=url,type,headline,club,published_at,source_id&type=in.(rumor,transfer)' +
      `&published_at=gte.${encodeURIComponent(since)}&url=not.is.null&order=id`,
  ),
  read('follow_targets?select=name,kind,detail'),
  readAll('club_squads?select=club,api_football_id,synced_at&order=club'),
  readAll('players?select=id,name,club&order=id'),
  readAll(
    'matches?select=home_team,away_team,kickoff_at' +
      `&kickoff_at=gte.${encodeURIComponent(new Date(Date.parse(since) - GAME_WINDOW_MS).toISOString())}&order=id`,
  ),
]);
// Each club's kickoffs, as index.ts reads them.
const kickoffs = new Map<string, number[]>();
for (const { home_team, away_team, kickoff_at } of parseRows('matches', matchRows, {
  home_team: 'string',
  away_team: 'string',
  kickoff_at: 'string',
})) {
  for (const team of [home_team, away_team]) {
    kickoffs.set(team, [...(kickoffs.get(team) ?? []), Date.parse(kickoff_at)]);
  }
}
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
const cached = await readCache(SQUADS_CACHE);
const cachedPlayers =
  cached === null ? [] : parseRows('players', JSON.parse(cached), PLAYER_COLUMNS);
if (cachedPlayers.length > players.length) {
  players = cachedPlayers;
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

const indexStart = performance.now();
const index = createPlayerIndex(players, targets);
const indexMs = performance.now() - indexStart;

// Google News links open Google's redirect pages, not the articles.
const picked =
  ARTICLES > 0
    ? stories
        .filter((story) => !story.url.startsWith('https://news.google.com/'))
        .toSorted((a, b) => b.published_at.localeCompare(a.published_at))
        .slice(0, ARTICLES)
    : stories;
const readStart = performance.now();
const cachedLeads = await readCache(LEADS_CACHE);
const leads: Map<string, string[] | null> = cachedLeads
  ? new Map(Object.entries(JSON.parse(cachedLeads)))
  : await readLeads(ARTICLES > 0 ? picked.map((story) => story.url) : []);
if (LEADS_CACHE && !cachedLeads) {
  await Deno.writeTextFile(LEADS_CACHE, JSON.stringify(Object.fromEntries(leads)));
}
const withLeads = picked.map((story) => ({ ...story, lead: leads.get(story.url) ?? [] }));
// As index.ts does: a story its article shows is news has no player to find.
const isNews = (story: (typeof withLeads)[number]) =>
  classifyWithLead(
    { title: story.headline, summary: '', url: story.url, publishedAt: story.published_at },
    story.lead,
    story.type === 'transfer' ? 'transfer' : 'rumor',
  ) === 'news';
const asNews = withLeads.filter(isNews);
const rumorStories = withLeads.filter((story) => !isNews(story));
const matchStart = performance.now();
const { drafts, news, unmatched, ambiguous } = buildReports(rumorStories, index, kickoffs);
const matchMs = performance.now() - matchStart;
const threads = toThreadRows(drafts, index);
const reportsByThread = Map.groupBy(drafts, draftKey);

const share = (n: number) =>
  rumorStories.length ? `${((100 * n) / rumorStories.length).toFixed(0)}%` : '0%';
const byType = Map.groupBy(stories, (story) => story.type);
console.log(
  `\nStories: ${stories.length} since ${since.slice(0, 10)} ` +
    `(rumor ${byType.get('rumor')?.length ?? 0}, transfer ${byType.get('transfer')?.length ?? 0})`,
);
console.log(
  `Players: ${players.length} (${playerSource}), indexed in ${indexMs.toFixed(0)} ms, ` +
    `${rumorStories.length} stories matched in ${matchMs.toFixed(0)} ms`,
);
if (ARTICLES > 0) {
  const outcomes = [...leads.values()];
  console.log(
    `Articles: ${picked.length} read in ${((performance.now() - readStart) / 1000).toFixed(1)} s, ` +
      `${outcomes.filter((lead) => lead === null).length} failed, ` +
      `${outcomes.filter((lead) => lead?.length === 0).length} with no paragraphs, ` +
      `${asNews.length} news by the article`,
  );
}
console.log(
  `Matched ${drafts.length} (${share(drafts.length)}), unmatched ${unmatched} (${share(unmatched)}), ` +
    `ambiguous ${ambiguous} (${share(ambiguous)}), threads ${threads.length}`,
);
// Stories index.ts makes news once their players are known.
for (const [why, group] of Map.groupBy(news, (story) => story.why)) {
  console.log(`
News, ${why} (${group.length} of ${rumorStories.length})`);
  for (const { url } of group) {
    const story = rumorStories.find((story) => story.url === url)!;
    console.log(`    ${story.published_at.slice(0, 10)} ${story.club} | ${story.headline}`);
  }
}

const day = (iso: string) => iso.slice(0, 10);
const quote = (lead: string[]) =>
  lead.map((paragraph) => `\n      > ${paragraph.slice(0, 240)}`).join('');
if (ARTICLES > 0) {
  console.log(`\nNews by the article, dropped (${asNews.length})`);
  for (const story of asNews) {
    console.log(`    ${day(story.published_at)} ${story.headline}${quote(story.lead.slice(0, 2))}`);
  }

  const label = (match: PlayerMatch) =>
    typeof match === 'string' ? match : `${match.name} (${match.club})`;
  const kinds = new Map<string, number>();
  const changes: string[] = [];
  for (const story of rumorStories) {
    const before = index.find(story.headline, []);
    const after = index.find(story.headline, story.lead);
    if (label(before) === label(after)) continue;
    const kind =
      typeof before !== 'string' && typeof after !== 'string'
        ? 'other player'
        : typeof after !== 'string'
          ? 'found'
          : typeof before !== 'string'
            ? `lost (${after})`
            : `${before} -> ${after}`;
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    changes.push(
      `  ${kind}: ${label(before)} -> ${label(after)} | ${story.headline}${quote(story.lead)}`,
    );
  }
  const tally = [...kinds].map(([kind, n]) => `${kind} ${n}`).join(', ');
  console.log(`\nPlayer, headline only -> with the article: ${tally || 'no change'}`);
  console.log(changes.join('\n'));

  // The stance and window each report gets from its headline alone, and with its article.
  const stanceChanges: string[] = [];
  const windowChanges: string[] = [];
  const stance = (said: { stance: string; stage: string | null }) =>
    `${said.stance}/${said.stage ?? '-'}`;
  for (const draft of drafts) {
    const story = rumorStories.find((story) => story.url === draft.url)!;
    const line = (before: string, after: string) =>
      `  ${before} -> ${after} | ${story.headline}${quote(story.lead.slice(0, 1))}`;
    const before = stance(stanceOf(story.headline));
    if (before !== stance(draft)) stanceChanges.push(line(before, stance(draft)));
    const window = windowOf(story.headline, story.published_at);
    if (window !== draft.transfer_window) {
      windowChanges.push(line(`${day(story.published_at)} ${window}`, draft.transfer_window));
    }
  }
  console.log(`\nStance, headline only -> with the article: ${stanceChanges.length} changed`);
  console.log(stanceChanges.join('\n'));
  console.log(`\nWindow, headline only -> with the article: ${windowChanges.length} changed`);
  console.log(windowChanges.join('\n'));
}

console.log('\nAmbiguous: the name fits several players');
for (const story of rumorStories.filter(
  (story) => index.find(story.headline, story.lead) === 'ambiguous',
)) {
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
