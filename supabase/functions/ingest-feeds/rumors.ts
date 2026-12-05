// Groups rumor and transfer stories that name a known player into rumor threads: one per player,
// club and transfer window. Pure: index.ts reads the stories and players and writes the rows.
import { anyOf, FEE_AGREED_WORDS, INTEREST_WORDS, TALKS_WORDS } from './classify.ts';
import { isAbbreviated, type Player, type PlayerIndex } from './players.ts';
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

/** What the thread builder made of a run's stories. */
export interface RumorBuild {
  drafts: ReportDraft[];
  /** Stories that name no known player. */
  unmatched: number;
  /** Stories whose first player named fits several players. */
  ambiguous: number;
}

// A signing phrase after a hedge or an article is a rumor: "set to complete", "could seal",
// "almost signed for", "a complete transfer rethink".
const UNHEDGED =
  '(?<!\\b(?:to|could|would|will|may|might|can|should|must|cannot|nearly|almost|never|not|a|an|the) )';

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
      // A new contract keeps him where he is.
      'sign(?:s|ed|ing)? (?:a )?new (?:\\S+ ){0,3}(?:deal|contract)',
      'extend(?:s|ed)? (?:\\S+ ){0,3}(?:deal|contract)',
      'commit(?:s|ted)? (?:his )?future',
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

/**
 * What a headline says about a move: its stance and the stage it moves the deal to, if any. A
 * headline no row places supports its thread and leaves the stage alone, whatever its story type:
 * one false signing would show a rumor as signed.
 */
export const stanceOf = (headline: string): { stance: ReportStance; stage: DealStage | null } => {
  const text = normalize(headline);
  const row = STANCES.find(({ words }) => words.test(text));
  return row ? { stance: row.stance, stage: row.stage } : { stance: 'supports', stage: null };
};

/**
 * The window a headline is about: the one it names ("January", "summer"), else by when it was
 * published (UTC): September to January for January, February to August for the summer.
 */
export const windowOf = (headline: string, publishedAt: string): TransferWindow => {
  if (/\bjanuary\b/i.test(headline)) return 'january';
  if (/\bsummer\b/i.test(headline)) return 'summer';
  const month = new Date(publishedAt).getUTCMonth();
  return month >= 1 && month <= 7 ? 'summer' : 'january';
};

/**
 * Builds a report for each story that names a known player. The thread's club is the story's
 * club, and the move is outbound when the player is in that club's squad.
 */
export const buildReports = (stories: RumorStory[], players: PlayerIndex): RumorBuild => {
  const build: RumorBuild = { drafts: [], unmatched: 0, ambiguous: 0 };
  for (const story of stories) {
    const player = players.find(story.headline);
    if (player === 'unmatched') build.unmatched++;
    else if (player === 'ambiguous') build.ambiguous++;
    else {
      build.drafts.push({
        player,
        club: story.club,
        transfer_window: windowOf(story.headline, story.published_at),
        direction: player.club === story.club ? 'outbound' : 'inbound',
        published_at: story.published_at,
        source_id: story.source_id,
        ...stanceOf(story.headline),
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

type ColumnTypes = { string: string; number: number; 'string | null': string | null };

const FITS: { [T in keyof ColumnTypes]: (value: unknown) => boolean } = {
  string: (value) => typeof value === 'string',
  number: (value) => typeof value === 'number',
  'string | null': (value) => value === null || typeof value === 'string',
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
