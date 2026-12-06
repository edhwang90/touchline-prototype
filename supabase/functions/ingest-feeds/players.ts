// Finds the catalog player a story is about, from squads named the way API-Football names
// players: "R. Gravenberch", "V. van Dijk", "A. Mac Allister", but also "Alisson Becker" and
// "Endrick". Pure: index.ts reads the players and the articles.
import { ALIASES } from './aliases.ts';
import { sentences } from './classify.ts';
import { type CatalogTarget, createNameMatcher, normalize, toPattern } from './tagger.ts';

/** A `players` row: a catalog club's player, named the way API-Football names him. */
export interface Player {
  id: number;
  name: string;
  club: string;
}

/**
 * Who a story is about: one player, a name that fits several players (`ambiguous`), known players
 * none of whom it's about (`unmatched`), or no known player at all (`nobody`).
 */
export type PlayerMatch = Player | 'ambiguous' | 'unmatched' | 'nobody';

/** Every catalog player, indexed once per run for matching stories. */
export interface PlayerIndex {
  /**
   * The player a story is about, from its headline and its article's opening paragraphs (`lead`).
   * The article outweighs the headline, so passing mentions don't count (bait headlines never get
   * here: their stories are news):
   * - Each time the article names a player he scores 3, and the headline's mention scores 1.
   * - He needs 4: named in the headline and once in the article, or twice in the article.
   * - Named in neither the headline nor the article's opening paragraph, where a story names its
   *   subject, he needs 9, three mentions: twice further down is context ("failed to sign Shaw
   *   competition … Shaw got injured").
   * - The highest score wins, and a tie goes to the player the article names first.
   * With no lead, it's the first player the headline names. A story that names no known player is
   * `nobody`; one whose players all fall short is `unmatched`.
   * When a name fits several players (both Bellinghams are "J. Bellingham"), it keeps those whose
   * club the same sentence names, else the story; if that doesn't leave one, those whose initial
   * matches the first name written before the surname.
   */
  find: (headline: string, lead: string[]) => PlayerMatch;
  /**
   * The one catalog club a story names, when every player it names is in that club's squad, or
   * null: when it names no club or several, or a player it names could be another club's.
   */
  squadClub: (headline: string, lead: string[]) => string | null;
  /** The player's full name as a text gives it ("Ryan Gravenberch" for "R. Gravenberch"), or null. */
  fullName: (text: string, player: Player) => string | null;
  byId: ReadonlyMap<number, Player>;
}

// One way a headline can name a player.
interface Entry {
  player: Player;
  /** The initial of an abbreviated API name ("R" for "R. Gravenberch"), folded; else null. */
  initial: string | null;
  /** The key is the player's whole API name ("Endrick", "Alisson Becker"), which counts anywhere. */
  whole: boolean;
}

// A player a name in a text may be, with the first name written before his surname, if any.
interface Candidate {
  player: Player;
  firstName: string | null;
  /** His entry's initial (see Entry). */
  initial: string | null;
}

// A name in a text that reads as a player's.
interface Mention {
  /** The name as matched, folded: a surname, or a whole API name. */
  key: string;
  /** The word written before it when that reads as a first name ("Lamine" in "Lamine Camara"). */
  firstName: string | null;
  /** None when the first name fits no player of that name: "Lamine Camara" isn't M. Camara. */
  candidates: Candidate[];
}

// Words that end names without telling players apart: "Vinícius Júnior" is "Vinícius".
const SUFFIXES = new Set(['Junior', 'Jr', 'Filho']);

// Surnames that are also everyday words. A headline's first word is capitalized whatever it is, so
// there they need the first name: "Young winger joins Chelsea" isn't about A. Young.
// shortcut: a hand list; when the dry run shows another word misfiring, add it here.
const COMMON_WORDS = new Set([
  'Bell',
  'Black',
  'Brown',
  'Burn',
  'Can',
  'Cash',
  'Gray',
  'Green',
  'Grey',
  'Hall',
  'Hill',
  'Holding',
  'Hope',
  'King',
  'Little',
  'Long',
  'Mount',
  'Pope',
  'Rice',
  'Rose',
  'Stones',
  'Ward',
  'White',
  'Wood',
  'Young',
]);

const ABBREVIATED = /^(\p{Lu})\.\s*(.+)$/u;
const CAPITALIZED = /^\p{Lu}/u;
// "Lewis", or two capitals: "JJ Gabriel".
const FIRST_NAME = /^\p{Lu}(?:\p{Ll}|\p{Lu}$)/u;
// The text before a player the headline only compares someone to, his first name optional: "the
// next Riccardo Calafiori", "'next Virgil van Dijk'", "than William Saliba". A bare "next" is his
// own next move: "next Garnacho transfer".
const COMPARED = /(?:\b[Tt]han|\b[Tt]he\s+[Nn]ext|['"][Nn]ext)\s+(?:\p{Lu}[\p{L}'-]*\s+)?$/u;
// An opening aside, naming players the story isn't about: "Forget Richarlison: Man Utd Discuss Deal
// to Sign Ivan Toney Instead", "Mix of Odegaard and De Bruyne: Arsenal Eyeing 27 G/A Star".
const ASIDE = /^[\s'"]*(?:[Ff]orget|[Mm]ix\s+[Oo]f)\s[^:]*:/u;
// The text around a player the story names as the one to replace or back up, not the one it's
// about: "to replace Kane", "an upgrade on Solanke", "a Díaz backup", "Van Dijk's successor".
const REPLACED_BEFORE =
  /(?:\b[Rr]eplac(?:e|es|ing)|\b[Rr]eplacement\s+for|\b[Uu]pgrade\s+on|\b[Cc]over\s+for|\b[Ss]uccessor\s+to|\b[Aa]lternative\s+to|\b[Ii]nstead\s+of|\b[Bb]ack-?up\s+(?:for|to)|\b[Dd]eputy\s+(?:for|to)|\b[Uu]nderstudy\s+to)\s+(?:\p{Lu}[\p{L}'-]*\s+)?$/u;
const REPLACED_AFTER =
  /^(?:['’]s)?\s+(?:[Rr]eplacement|[Bb]ack-?up|[Ss]uccessor|[Uu]nderstudy|[Hh]eir|[Aa]lternative|[Dd]eputy|[Ss]tand-in)\b/u;

// What naming a player is worth, and what a story's player needs (see PlayerIndex.find).
const HEADLINE_SCORE = 1;
const LEAD_SCORE = 3;
const MIN_SCORE = 4;
const MIN_SCORE_FURTHER_DOWN = 3 * LEAD_SCORE;

/** True when an API name starts with an initial, like "R. Gravenberch". */
export const isAbbreviated = (name: string): boolean => ABBREVIATED.test(name);

// The keys a headline can name a player by, each with how it names him.
const entriesOf = (player: Player): [string, Entry][] => {
  const name = normalize(player.name);
  const abbreviated = ABBREVIATED.exec(name);
  if (abbreviated) {
    // The surname after the initial. One that starts with a particle ("van Dijk") also matches
    // capitalized ("Van Dijk"), as headlines write it at the start of a sentence.
    const [, initial, surname] = abbreviated;
    const entry: Entry = { player, initial, whole: false };
    const capitalized = surname[0].toUpperCase() + surname.slice(1);
    return [...new Set([surname, capitalized])].map((key) => [key, entry]);
  }
  const words = name
    .split(/\s+/)
    .filter((word) => CAPITALIZED.test(word) && word.length >= 3 && !SUFFIXES.has(word));
  // A longer name's first two words name him too: "Jacobo Ramón" for "Jacobo Ramón Naveros".
  const parts = name.split(/\s+/);
  const shortNames = parts.length > 2 ? [parts.slice(0, 2).join(' ')] : [];
  return [
    ...[name, ...shortNames].map((key): [string, Entry] => [
      key,
      { player, initial: null, whole: true },
    ]),
    ...(name.includes(' ') ? words : []).map((word): [string, Entry] => [
      word,
      { player, initial: null, whole: false },
    ]),
  ];
};

// The headline's own spelling of a folded word, accents and all.
const originalWord = (text: string, folded: string): string =>
  text.match(/[\p{L}\p{M}'’-]+/gu)?.find((word) => normalize(word) === folded) ?? folded;

/**
 * Indexes the players, with the catalog's clubs and leagues. Matching is whole words and keeps
 * case, so "rice" isn't D. Rice. A surname standing alone counts only when it reads as a name:
 * - The word before it isn't capitalized, unless it's a possessive ("Villa's Abraham") or a first
 *   name with the player's initial ("Kevin Schade"). So "Old Trafford" isn't J. Trafford, and
 *   in a Title Case headline ("Arsenal Get Green Light to Sign Kevin Schade") only full names count.
 *   A word of a catalog name or alias is never a first name: "Premier League Hall" isn't L. Hall.
 * - The word after it isn't capitalized: "White Hart Lane" isn't B. White.
 * - At the start of the headline, it isn't an everyday word like "Young" or "Rice".
 * A player's whole API name ("Endrick", "Alisson Becker"), or a longer one's first two words
 * ("Jacobo Ramón" for "Jacobo Ramón Naveros"), counts wherever it stands.
 * No name counts where the headline only compares someone to the player ("the next Riccardo
 * Calafiori", "than William Saliba") or sets him aside ("Forget Richarlison: …").
 */
export const createPlayerIndex = (players: Player[], targets: CatalogTarget[]): PlayerIndex => {
  const named = createNameMatcher(targets);
  // shortcut: a player whose own first name is a catalog word ("Milan") isn't found by it; give
  // such words back when the dry run shows one.
  const catalogWords = new Set(
    targets
      .flatMap((target) => [target.name, ...(ALIASES[target.name] ?? [])])
      .flatMap((name) => normalize(name).split(/\s+/)),
  );
  const byKey = new Map<string, Entry[]>();
  for (const player of players) {
    for (const [key, entry] of entriesOf(player)) {
      byKey.set(key, [...(byKey.get(key) ?? []), entry]);
    }
  }
  const alternatives = [...byKey.keys()].sort((a, b) => b.length - a.length).map(toPattern);
  const matcher = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}])`,
    'gu',
  );

  // Each name in the text that reads as a player's, in order, with the players it may be.
  const mentions = (text: string): Mention[] => {
    if (byKey.size === 0) return [];
    const folded = normalize(text);
    const asideEnd = ASIDE.exec(folded)?.[0].length ?? 0;
    const found: Mention[] = [];
    for (const match of folded.matchAll(matcher)) {
      const before = folded.slice(0, match.index);
      const after = folded.slice(match.index + match[0].length);
      if (
        match.index < asideEnd ||
        COMPARED.test(before) ||
        REPLACED_BEFORE.test(before) ||
        REPLACED_AFTER.test(after)
      ) {
        continue;
      }
      const previous = /([\p{L}\p{N}'.-]+)\s+$/u.exec(before)?.[1] ?? null;
      const capitalizedBefore =
        previous !== null && CAPITALIZED.test(previous) && !/'s?$/.test(previous);
      const firstName =
        capitalizedBefore && FIRST_NAME.test(previous) && !catalogWords.has(previous)
          ? previous
          : null;
      const capitalizedAfter = /^\s+\p{Lu}/u.test(after);
      const atStart = /^[\s'"(]*$/.test(before) || /:\s*['"]?$/.test(before);
      const key = match[0].replace(/\s+/g, ' ');

      const candidates: Candidate[] = [];
      for (const { player, initial, whole } of byKey.get(key) ?? []) {
        if (whole) candidates.push({ player, firstName: null, initial });
        else if (capitalizedBefore) {
          if (firstName?.[0] === initial) candidates.push({ player, firstName, initial });
        } else if (!capitalizedAfter && !(atStart && COMMON_WORDS.has(key))) {
          candidates.push({ player, firstName: null, initial });
        }
      }
      found.push({ key, firstName, candidates });
    }
    return found;
  };

  const clubsIn = (text: string) => new Set(named(text).map((target) => target.name));

  // The players one name can be: those at a club the first of `clubSets` to name any of their
  // clubs names, then the one whose first name the text gives, if only one is.
  const narrow = (candidates: Candidate[], ...clubSets: ReadonlySet<string>[]): Player[] => {
    const narrowed =
      clubSets
        .map((clubs) => candidates.filter((c) => clubs.has(c.player.club)))
        .find((atNamedClub) => atNamedClub.length > 0) ?? candidates;
    const byFirstName = narrowed.filter((c) => c.firstName !== null);
    return (byFirstName.length === 1 ? byFirstName : narrowed).map((c) => c.player);
  };

  const pick = (players: Player[]): PlayerMatch =>
    players.length === 1 ? players[0] : 'ambiguous';

  const clubNames = new Set(targets.filter((t) => t.kind === 'club').map((t) => t.name));

  // The players a story names, each by the players its name can be, with its score (see find).
  const scoreStory = (headline: string, lead: string[]) => {
    const storyClubs = clubsIn([headline, ...lead].join('\n'));
    // Sentence by sentence: one that opens with "Young" reads like a headline that does, and a
    // club named beside a name counts before clubs named elsewhere. The article goes first, so
    // a tie goes to whoever it names first. `leads` marks where a story names its subject.
    const texts = [
      ...sentences(lead.slice(0, 1)).map((text) => ({ text, points: LEAD_SCORE, leads: true })),
      ...sentences(lead.slice(1)).map((text) => ({ text, points: LEAD_SCORE, leads: false })),
      { text: headline, points: HEADLINE_SCORE, leads: true },
    ].map(({ text, points, leads }) => ({
      points,
      leads,
      clubs: clubsIn(text),
      mentions: mentions(text),
    }));
    // Each surname's first-name initials, as the story writes them: after "Lamine Camara", a
    // bare "Camara" isn't M. Camara either.
    const initials = new Map<string, Set<string>>();
    for (const { key, firstName } of texts.flatMap((text) => text.mentions)) {
      if (firstName) initials.set(key, (initials.get(key) ?? new Set()).add(firstName[0]));
    }
    // Scored by the players a mention can be, so a name that fits several scores as one.
    const scores = new Map<string, { players: Player[]; score: number; leads: boolean }>();
    for (const { points, leads, clubs, mentions } of texts) {
      for (const { key, firstName, candidates } of mentions) {
        const given = firstName ? undefined : initials.get(key);
        const fitting = given
          ? candidates.filter((c) => c.initial === null || given.has(c.initial))
          : candidates;
        if (fitting.length === 0) continue;
        const players = narrow(fitting, clubs, storyClubs);
        const id = players.map((player) => player.id).join();
        const { score = 0, leads: led = false } = scores.get(id) ?? {};
        scores.set(id, { players, score: score + points, leads: led || leads });
      }
    }
    return scores;
  };

  return {
    find: (headline, lead) => {
      if (lead.length === 0) {
        const first = mentions(headline).find((mention) => mention.candidates.length > 0);
        return first ? pick(narrow(first.candidates, clubsIn(headline))) : 'nobody';
      }
      const scores = scoreStory(headline, lead);
      let best: { players: Player[]; score: number } | undefined;
      for (const entry of scores.values()) {
        const needs = entry.leads ? MIN_SCORE : MIN_SCORE_FURTHER_DOWN;
        if (entry.score >= needs && entry.score > (best?.score ?? 0)) best = entry;
      }
      if (best) return pick(best.players);
      return scores.size > 0 ? 'unmatched' : 'nobody';
    },
    squadClub: (headline, lead) => {
      const text = [headline, ...lead].join('\n');
      const clubs = [...clubsIn(text)].filter((name) => clubNames.has(name));
      if (clubs.length !== 1) return null;
      const [club] = clubs;
      const named = [...scoreStory(headline, lead).values()];
      return named.every(({ players }) => players.every((p) => p.club === club)) ? club : null;
    },
    fullName: (text, player) => {
      const abbreviated = ABBREVIATED.exec(player.name);
      if (!abbreviated) return null;
      for (const { candidates } of mentions(text)) {
        const named = candidates.find((c) => c.player.id === player.id && c.firstName !== null);
        if (named?.firstName) return `${originalWord(text, named.firstName)} ${abbreviated[2]}`;
      }
      return null;
    },
    byId: new Map(players.map((player) => [player.id, player])),
  };
};
