// Groups rumor and transfer stories that name a known player into rumor threads: one per player,
// club and transfer window. Pure: index.ts reads the stories and players and writes the rows.
import {
  anyOf,
  FEE_AGREED_WORDS,
  INTEREST_WORDS,
  type StoryType,
  TALKS_WORDS,
} from './classify.ts';
import { isAbbreviated, type Player, type PlayerIndex, type PlayerMatch } from './players.ts';
import { normalize } from './tagger.ts';

/** A transfer window, as the `transfer_window` enum names it. */
export type TransferWindow = 'january' | 'summer';

/** Whether a player would join (inbound) or leave (outbound) the thread's club. */
export type Direction = 'inbound' | 'outbound';

/** How far a deal has got, as the `deal_stage` enum names it. */
export type DealStage = 'rumor' | 'interest' | 'talks' | 'fee_agreed' | 'signed';

/** What a report says about its thread, as the `report_stance` enum names it. */
export type ReportStance =
  'first_report' | 'supports' | 'new_detail' | 'disputes' | 'denies' | 'confirms' | 'fee_agreed';

/** A stored rumor or transfer story, as the thread builder reads it. */
export interface RumorStory {
  url: string;
  headline: string;
  /** The first catalog club its title names. */
  club: string;
  published_at: string;
  source_id: string;
  /** Its article's opening paragraphs, or none when they couldn't be read. Never stored. */
  lead: string[];
}

/** A report built from one story, with the thread it belongs to by key. */
export interface ReportDraft {
  player: Player;
  club: string;
  transfer_window: TransferWindow;
  direction: Direction;
  published_at: string;
  source_id: string;
  stance: ReportStance;
  stage: DealStage | null;
  claim: string;
  url: string;
}

/** A `rumor_threads` row to create. */
export interface ThreadRow {
  player_id: number;
  club: string;
  transfer_window: TransferWindow;
  direction: Direction;
  title: string;
  summary: string;
}

/** A `rumor_threads` row as stored. */
export interface StoredThread {
  id: string;
  player_id: number;
  club: string;
  transfer_window: string;
  title: string;
  summary: string;
}

/** A report's claim and when it was published, stored or about to be. */
export interface ThreadReport {
  thread_id: string;
  url: string;
  claim: string;
  published_at: string;
}

/**
 * Why a rumor or transfer story is news after all: it names no known player, it's about a club's
 * game (`aboutAGame`) or its own players (`aboutOwnPlayers`), or it's about its own player's new
 * contract.
 */
export type NewsReason = 'nobody' | 'game' | 'own-players' | 'contract';

/** A rumor or transfer story that's news after all, and why. */
export interface NewsStory {
  url: string;
  why: NewsReason;
}

/** What the thread builder made of a run's stories. */
export interface RumorBuild {
  drafts: ReportDraft[];
  /** Stories that are news, not a move, so they get no report. */
  news: NewsStory[];
  /** Stories that name known players, none of them enough to be who it's about. */
  unmatched: number;
  /** Stories whose first player named fits several players. */
  ambiguous: number;
}

/** Each catalog club's kickoff times, in ms. */
export type Kickoffs = ReadonlyMap<string, number[]>;

/** How far before or after a club's game a story about its performance is about that game. */
export const GAME_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const PERFORMANCE = anyOf(['performance']);

/**
 * Whether a story is about a club's game, not a move: it says "performance", names one club and
 * only that club's players, and came out within 3 days of one of that club's games.
 */
export const aboutAGame = (story: RumorStory, players: PlayerIndex, kickoffs: Kickoffs) => {
  if (!PERFORMANCE.test([story.headline, ...story.lead].join('\n'))) return false;
  const club = players.squadClub(story.headline, story.lead);
  const published = Date.parse(story.published_at);
  return (
    club !== null &&
    (kickoffs.get(club) ?? []).some((kickoff) => Math.abs(kickoff - published) <= GAME_WINDOW_MS)
  );
};

// A signing phrase after a hedge or an article is a rumor: "set to complete", "could seal",
// "almost signed for", "a complete transfer rethink".
const UNHEDGED =
  '(?<!\\b(?:to|could|would|will|may|might|can|should|must|cannot|nearly|almost|never|not|a|an|the) )';

// A new contract keeps him where he is.
const NEW_CONTRACT_WORDS = [
  'sign(?:s|ed|ing)? (?:a )?new (?:\\S+ ){0,3}(?:deal|contract)',
  'extend(?:s|ed)? (?:\\S+ ){0,3}(?:deal|contract)',
  'commit(?:s|ted)? (?:his )?future',
  'contract extension',
];
const NEW_CONTRACT = anyOf(NEW_CONTRACT_WORDS);
// A new contract already signed, as prose says it: not "unlikely to sign a new contract".
const NEW_CONTRACT_DONE_WORDS =
  'ha(?:s|ve) (?:now |officially |just )?(?:signed (?:a )?new (?:\\S+ ){0,3}(?:deal|contract)|extended (?:\\S+ ){0,3}(?:deal|contract)|committed (?:his )?(?:\\S+ )?future)';
const NEW_CONTRACT_DONE = anyOf([NEW_CONTRACT_DONE_WORDS]);

// What a headline says about a move, first match wins. A phrase that would otherwise hit a later
// row's words comes before it: "joins race" is interest, not a signing.
const STANCES: { words: RegExp; stance: ReportStance; stage: DealStage | null }[] = [
  {
    words: anyOf([
      'deny',
      'denies',
      'denied',
      'rule out',
      'rules out',
      'ruled out',
      'no plans to (?:leave|sell)',
      'not for sale',
      'reject',
      'rejects',
      'rejected',
      'turn down',
      'turns down',
      'turned down',
      ...NEW_CONTRACT_WORDS,
    ]),
    stance: 'denies',
    stage: null,
  },
  {
    words: anyOf([
      'dealt (?:a )?(?:\\p{L}+ )?blow',
      'pull out',
      'pulls out',
      'pulled out',
      'drop out',
      'drops out',
      'cool(?:s|ed)? (?:their |his )?interest',
      'go cold',
      'goes cold',
      'went cold',
      'snub',
      'snubs',
      'snubbed',
      'setback',
    ]),
    stance: 'disputes',
    stage: null,
  },
  {
    words: anyOf([
      ...FEE_AGREED_WORDS,
      'agreement (?:has been |was )?reached',
      'reach(?:es|ed)? (?:an )?agreement',
    ]),
    stance: 'fee_agreed',
    stage: 'fee_agreed',
  },
  { words: anyOf(['join(?:s|ed)? (?:the )?race']), stance: 'supports', stage: 'interest' },
  {
    // Only phrases that name the move: a player "joins exclusive club" and a team "seals comeback".
    // Tabloids shout "DEAL DONE" over rumors, and an "official offer" is still an offer.
    words: anyOf(
      [
        '(?:complete[sd]?|confirm(?:s|ed)?|announce[sd]?) (?:the )?(?:\\S+ )?signing of',
        '(?:completes?|seal(?:s|ed)?) (?:his |a |the )?(?:\\S+ )?(?:move|transfer|switch|loan)',
        // Not a fee or "for free": "X, signed for £50m, faces the axe" looks back.
        'sign(?:s|ed) for(?! [£$€\\d]| free)',
        'join(?:s|ed) (?:[^\\s,:;]+ ){0,4}on (?:a )?(?:\\S+ )?(?:loan|deal|transfer)',
        'unveiled as',
        'unveils',
        'officially (?:joins?|joined|signs?|signed|completes?|completed)',
        "it's official",
        '(?:made|now) official',
        'official(?=\\s*:)',
      ].map((phrase) => `${UNHEDGED}(?:${phrase})`),
    ),
    stance: 'confirms',
    stage: 'signed',
  },
  { words: anyOf(['here we go']), stance: 'confirms', stage: 'fee_agreed' },
  {
    words: anyOf([
      ...TALKS_WORDS,
      'negotiations',
      'negotiating',
      'approached',
      'enquiry',
      'enquiries',
      'inquiry',
      'inquiries',
      'inquire',
      'contact',
    ]),
    stance: 'new_detail',
    stage: 'talks',
  },
  {
    words: anyOf([
      ...INTEREST_WORDS,
      'track',
      'tracks',
      'targeted',
      'scouts',
      'wanted',
      'shortlist',
      'shortlisted',
    ]),
    stance: 'supports',
    stage: 'interest',
  },
];

// Contract talks are about staying, not a move.
const NOT_CONTRACT =
  '(?! (?:(?:over|about|on|for) )?(?:a |an |his )?(?:new |fresh |improved )?(?:contract|extension))';

// What an article's opening paragraph says about a move, first match wins. Narrower than the
// headline's words, which prose uses for other things ("ruled out for six weeks", "title bid"),
// and only what's done, since prose hedges and negates ("unlikely to sign a new contract", "does
// not rule out a sale"). It never confirms a move or agrees a fee: prose recaps old moves
// ("completed his move in 2023").
const PROSE_STANCES: { words: RegExp; stance: ReportStance; stage: DealStage | null }[] = [
  {
    words: anyOf([
      NEW_CONTRACT_DONE_WORDS,
      "(?<!(?:not|never|n't) )rul(?:es|ed) out (?:a |an |any |the )?(?:\\S+ )?(?:move|exit|transfer|sale|departure|loan|leaving|selling|sending)",
      'not for sale',
      'no plans to (?:leave|sell)',
      '(?:decided|decides|opted|chose) (?:not to sell|against selling)',
      '(?:rejected|turned down) (?:a |an |the )?(?:\\S+ ){0,3}(?:bids?|offers?|approach(?:es)?|proposals?)',
      "(?<!(?:not|n't) )den(?:y|ies|ied) (?:\\S+ ){0,3}(?:interest|rumou?rs|reports|links|claims)",
    ]),
    stance: 'denies',
    stage: null,
  },
  {
    words: anyOf([
      'pull(?:s|ed)? out of (?:the )?(?:race|talks|deal|move|running)',
      'cool(?:s|ed)? (?:their |his |its )?interest',
      'withdr(?:aw|aws|awn|ew) (?:their |his |its )?interest',
      'interest (?:has )?cooled',
      'go(?:es)? cold',
      'gone cold',
      'went cold',
      'walk(?:s|ed)? away from (?:the )?(?:deal|talks)',
    ]),
    stance: 'disputes',
    stage: null,
  },
  {
    words: anyOf([
      `(?:open|opens|opened|opening|hold|holds|held|holding|in|advanced|initial|formal|fresh) talks${NOT_CONTRACT}`,
      '(?:in|opened|advanced|ongoing|fresh|formal) negotiations',
      `negotiating${NOT_CONTRACT}`,
      'approached',
      'enquir(?:y|ies|ed)',
      'inquir(?:y|ies|ed)',
      'ma(?:ke|kes|de) contact',
      '(?:submit|submits|submitted|launch|launches|launched|lodge|lodges|lodged|make|makes|made|table|tables|tabled) (?:a |an )?(?:\\S+ ){0,3}(?:bid|offer|approach|proposal)',
      '[£€$]\\s?\\d[\\d.,]*(?:m|bn|k)? (?:bid|offer)',
    ]),
    stance: 'new_detail',
    stage: 'talks',
  },
  {
    words: anyOf([
      // Not "on target", "keen to keep him" or "former chief scout".
      ...INTEREST_WORDS.filter(
        (word) => !/^(?:eye|eyes|target|targets|want|wants|keen|scout)$/.test(word),
      ),
      'keen on',
      'keen to (?:sign|bring|land|add|secure|move|join|leave|return)',
      'join(?:s|ed)? (?:the )?race',
      'keep(?:s|ing)? tabs',
      'targeted',
      'scouts',
      'shortlist(?:ed)?',
      'admirers',
      'suitors',
      'pursuit',
      'pursu(?:e|es|ing)',
    ]),
    stance: 'supports',
    stage: 'interest',
  },
];

/**
 * What a story says about a move: its stance and the stage it moves the deal to, if any. The
 * opening paragraph of its article (`lead`) says it, in narrower words, since the article outweighs
 * the headline. When no row places the article, the headline does. An agreed fee or signing the
 * opening paragraph shows is a new contract denies the move. A story that places nowhere supports
 * its thread and leaves the stage alone, whatever its story type: one false signing would show a
 * rumor as signed.
 */
export const stanceOf = (
  headline: string,
  lead: string[] = [],
): { stance: ReportStance; stage: DealStage | null } => {
  const opening = normalize(lead[0] ?? '');
  const row =
    PROSE_STANCES.find(({ words }) => words.test(opening)) ??
    STANCES.find(({ words }) => words.test(normalize(headline)));
  // "Agreement reached" over a new contract: he stays.
  if ((row?.stance === 'fee_agreed' || row?.stance === 'confirms') && NEW_CONTRACT.test(opening)) {
    return { stance: 'denies', stage: null };
  }
  return row ? { stance: row.stance, stage: row.stage } : { stance: 'supports', stage: null };
};

// Only wording that looks ahead: in December, "this summer" and "the summer" look back.
const NEXT_WINDOW: Record<TransferWindow, RegExp> = {
  january: /\b(?:next|coming|upcoming) january\b/i,
  summer: /\b(?:next|coming|upcoming) summer\b/i,
};

/**
 * The window a story is about: the one its headline names ("January", "summer"), else the one the
 * opening paragraph of its article (`lead`) looks ahead to ("next summer", "the upcoming January
 * window"), else by when it was published (UTC): September to January for January, February to
 * August for the summer.
 */
export const windowOf = (
  headline: string,
  publishedAt: string,
  lead: string[] = [],
): TransferWindow => {
  if (/\bjanuary\b/i.test(headline)) return 'january';
  if (/\bsummer\b/i.test(headline)) return 'summer';
  const ahead = (['january', 'summer'] as const).filter((window) =>
    NEXT_WINDOW[window].test(lead[0] ?? ''),
  );
  if (ahead.length === 1) return ahead[0];
  const month = new Date(publishedAt).getUTCMonth();
  return month >= 1 && month <= 7 ? 'summer' : 'january';
};

const OWN_PLAYER_WORDS = anyOf(['return', 'performance', 'rating']);

/**
 * Whether a story is about a club's own players, not a move: it says "return", "performance" or
 * "rating", and names one club and only that club's players.
 */
export const aboutOwnPlayers = (story: RumorStory, players: PlayerIndex) =>
  OWN_PLAYER_WORDS.test([story.headline, ...story.lead].join('\n')) &&
  players.squadClub(story.headline, story.lead) !== null;

// Why a story that names a known player is news, or null when it's about a move. A new contract
// for a player in the story club's squad counts in the headline, or in the opening paragraph once
// it's signed ("an offer to extend his deal" is still a move story). Further down, articles recall
// old extensions.
const whyNews = (
  story: RumorStory,
  player: Exclude<PlayerMatch, 'nobody'>,
  players: PlayerIndex,
  kickoffs: Kickoffs,
): NewsReason | null => {
  if (aboutAGame(story, players, kickoffs)) return 'game';
  if (aboutOwnPlayers(story, players)) return 'own-players';
  const ownPlayer = typeof player === 'object' && player.club === story.club;
  const contract =
    NEW_CONTRACT.test(normalize(story.headline)) ||
    NEW_CONTRACT_DONE.test(normalize(story.lead[0] ?? ''));
  return ownPlayer && contract ? 'contract' : null;
};

/**
 * Builds a report for each story that names a known player, unless the story is news after all
 * (`NewsReason`). The thread's club is the story's club, and the move is outbound when the player
 * is in that club's squad.
 */
export const buildReports = (
  stories: RumorStory[],
  players: PlayerIndex,
  kickoffs: Kickoffs,
): RumorBuild => {
  const build: RumorBuild = { drafts: [], news: [], unmatched: 0, ambiguous: 0 };
  for (const story of stories) {
    const player = players.find(story.headline, story.lead);
    if (player === 'nobody') {
      build.news.push({ url: story.url, why: 'nobody' });
      continue;
    }
    const why = whyNews(story, player, players, kickoffs);
    if (why) build.news.push({ url: story.url, why });
    else if (player === 'unmatched') build.unmatched++;
    else if (player === 'ambiguous') build.ambiguous++;
    else {
      build.drafts.push({
        player,
        club: story.club,
        transfer_window: windowOf(story.headline, story.published_at, story.lead),
        direction: player.club === story.club ? 'outbound' : 'inbound',
        published_at: story.published_at,
        source_id: story.source_id,
        ...stanceOf(story.headline, story.lead),
        claim: story.headline,
        url: story.url,
      });
    }
  }
  return build;
};

/** The key `rumor_threads` is unique on. */
export const threadKey = (thread: { player_id: number; club: string; transfer_window: string }) =>
  `${thread.player_id}|${thread.club}|${thread.transfer_window}`;

/** The key of the thread a draft belongs to. */
export const draftKey = (draft: ReportDraft) =>
  threadKey({
    player_id: draft.player.id,
    club: draft.club,
    transfer_window: draft.transfer_window,
  });

type Dated = { published_at: string; url: string };

// Newest first. Equal times fall back to the url, so reruns pick the same report.
const byNewest = (a: Dated, b: Dated) =>
  Date.parse(b.published_at) - Date.parse(a.published_at) ||
  (a.url < b.url ? 1 : a.url > b.url ? -1 : 0);

const newestClaim = (reports: (Dated & { claim: string })[]) => reports.toSorted(byNewest)[0].claim;

// Each player's full name, from the newest claim that gives it, in any of his threads: one
// headline's "Ryan Gravenberch" names him in every thread.
const fullNames = (
  reports: (Dated & { claim: string; player: Player | undefined })[],
  players: PlayerIndex,
): Map<number, string> => {
  const names = new Map<number, string>();
  for (const { claim, player } of reports.toSorted(byNewest)) {
    if (!player || names.has(player.id)) continue;
    const name = players.fullName(claim, player);
    if (name) names.set(player.id, name);
  }
  return names;
};

/**
 * The threads the drafts need, one per key, to create where missing: titled with the player's full
 * name when a headline gives it, else his API name, and summed up by the newest claim.
 */
export const toThreadRows = (drafts: ReportDraft[], players: PlayerIndex): ThreadRow[] => {
  const names = fullNames(drafts, players);
  return [...Map.groupBy(drafts, draftKey).values()].map((group) => {
    const [{ player, club, transfer_window, direction }] = group;
    return {
      player_id: player.id,
      club,
      transfer_window,
      direction,
      title: names.get(player.id) ?? player.name,
      summary: newestClaim(group),
    };
  });
};

/** The `rumor_reports` rows for the drafts, given each thread's id by key. */
export const toReportRows = (drafts: ReportDraft[], threadIds: ReadonlyMap<string, string>) =>
  drafts.flatMap((draft) => {
    const thread_id = threadIds.get(draftKey(draft));
    if (!thread_id) return [];
    const { published_at, source_id, stance, stage, claim, url } = draft;
    return [{ thread_id, published_at, source_id, stance, stage, claim, url }];
  });

/**
 * The title and summary each thread with reports should have, where that differs from what's
 * stored. The summary is its newest claim, and an abbreviated title becomes the player's full name
 * once any of his reports gives it. Worked out from the stored reports, not from what a run
 * added, so reports read out of order, or a run that stopped halfway, are put right by the next.
 */
export const threadUpdates = (
  threads: StoredThread[],
  reports: ThreadReport[],
  players: PlayerIndex,
): { id: string; title: string; summary: string }[] => {
  const playerOf = new Map(
    threads.map((thread) => [thread.id, players.byId.get(thread.player_id)]),
  );
  const names = fullNames(
    reports.map((report) => ({ ...report, player: playerOf.get(report.thread_id) })),
    players,
  );
  const byThread = Map.groupBy(reports, (report) => report.thread_id);
  return threads.flatMap((thread) => {
    const own = byThread.get(thread.id);
    if (!own) return [];
    const title = isAbbreviated(thread.title)
      ? (names.get(thread.player_id) ?? thread.title)
      : thread.title;
    const summary = newestClaim(own);
    return title === thread.title && summary === thread.summary
      ? []
      : [{ id: thread.id, title, summary }];
  });
};

type ColumnTypes = {
  string: string;
  number: number;
  'string | null': string | null;
  story_type: StoryType;
};

const FITS: { [T in keyof ColumnTypes]: (value: unknown) => boolean } = {
  string: (value) => typeof value === 'string',
  number: (value) => typeof value === 'number',
  'string | null': (value) => value === null || typeof value === 'string',
  story_type: (value) => value === 'news' || value === 'transfer' || value === 'rumor',
};

/**
 * Narrows rows read from the database to the columns a caller reads, by their JS type. Throws on
 * a row that doesn't fit.
 */
export const parseRows = <S extends Record<string, keyof ColumnTypes>>(
  table: string,
  rows: unknown,
  columns: S,
): { [K in keyof S]: ColumnTypes[S[K]] }[] => {
  if (!Array.isArray(rows)) throw new Error(`${table}: expected rows`);
  return rows.map((row: unknown) => {
    const record = (row ?? {}) as Record<string, unknown>;
    for (const [column, type] of Object.entries(columns)) {
      if (!FITS[type](record[column])) {
        throw new Error(`${table}: unexpected row ${JSON.stringify(row)}`);
      }
    }
    return record as { [K in keyof S]: ColumnTypes[S[K]] };
  });
};
