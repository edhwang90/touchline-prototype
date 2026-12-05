// Finds the catalog player a headline is about, from squads named the way API-Football names
// players: "R. Gravenberch", "V. van Dijk", "A. Mac Allister", but also "Alisson Becker" and
// "Endrick". Pure: index.ts reads the players.
import { ALIASES } from './aliases.ts';
import { type CatalogTarget, createNameMatcher, normalize, toPattern } from './tagger.ts';

/** A `players` row: a catalog club's player, named the way API-Football names him. */
export interface Player {
  id: number;
  name: string;
  club: string;
}

/** Who a headline is about: one player, nobody known, or a name that fits several players. */
export type PlayerMatch = Player | 'unmatched' | 'ambiguous';

/** Every catalog player, indexed once per run for matching headlines. */
export interface PlayerIndex {
  /**
   * The player a headline is about: the first player it names. When a name fits several players
   * (both Bellinghams are "J. Bellingham"), it keeps those whose club the headline names; if that
   * doesn't leave one, those whose initial matches the first name before the surname.
   */
  find: (headline: string) => PlayerMatch;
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

// A player named in a headline, with the first name written before his surname, if any.
interface Candidate {
  player: Player;
  firstName: string | null;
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
const FIRST_NAME = /^\p{Lu}\p{Ll}/u;
// The text before a player the headline only compares someone to, his first name optional: "the
// next Riccardo Calafiori", "'next Virgil van Dijk'", "than William Saliba". A bare "next" is his
// own next move: "next Garnacho transfer".
const COMPARED = /(?:\b[Tt]han|\b[Tt]he\s+[Nn]ext|['"][Nn]ext)\s+(?:\p{Lu}[\p{L}'-]*\s+)?$/u;
// An opening aside, naming players the story isn't about: "Forget Richarlison: Man Utd Discuss Deal
// to Sign Ivan Toney Instead", "Mix of Odegaard and De Bruyne: Arsenal Eyeing 27 G/A Star".
const ASIDE = /^[\s'"]*(?:[Ff]orget|[Mm]ix\s+[Oo]f)\s[^:]*:/u;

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
  return [
    [name, { player, initial: null, whole: true }],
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
 * A player's whole API name ("Endrick", "Alisson Becker") counts wherever it stands.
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
  const mentions = (text: string): Candidate[][] => {
    if (byKey.size === 0) return [];
    const folded = normalize(text);
    const asideEnd = ASIDE.exec(folded)?.[0].length ?? 0;
    const found: Candidate[][] = [];
    for (const match of folded.matchAll(matcher)) {
      const before = folded.slice(0, match.index);
      if (match.index < asideEnd || COMPARED.test(before)) continue;
      const after = folded.slice(match.index + match[0].length);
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
      for (const entry of byKey.get(key) ?? []) {
        if (entry.whole) candidates.push({ player: entry.player, firstName: null });
        else if (capitalizedBefore) {
          if (firstName?.[0] === entry.initial) {
            candidates.push({ player: entry.player, firstName });
          }
        } else if (!capitalizedAfter && !(atStart && COMMON_WORDS.has(key))) {
          candidates.push({ player: entry.player, firstName: null });
        }
      }
      if (candidates.length > 0) found.push(candidates);
    }
    return found;
  };

  return {
    find: (headline) => {
      const [candidates] = mentions(headline);
      if (!candidates) return 'unmatched';
      if (candidates.length === 1) return candidates[0].player;
      const clubs = new Set(named(headline).map((target) => target.name));
      const atNamedClub = candidates.filter((c) => clubs.has(c.player.club));
      const narrowed = atNamedClub.length > 0 ? atNamedClub : candidates;
      if (narrowed.length === 1) return narrowed[0].player;
      const byFirstName = narrowed.filter((c) => c.firstName !== null);
      return byFirstName.length === 1 ? byFirstName[0].player : 'ambiguous';
    },
    fullName: (text, player) => {
      const abbreviated = ABBREVIATED.exec(player.name);
      if (!abbreviated) return null;
      for (const candidates of mentions(text)) {
        const named = candidates.find((c) => c.player.id === player.id && c.firstName !== null);
        if (named?.firstName) return `${originalWord(text, named.firstName)} ${abbreviated[2]}`;
      }
      return null;
    },
    byId: new Map(players.map((player) => [player.id, player])),
  };
};
