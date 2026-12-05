// Tags a feed item with the club and competition it is about, by name, from follow_targets.
import { ALIASES, NOT_CLUBS } from './aliases.ts';
import type { FeedItem } from './feed.ts';

/** A `follow_targets` row, as the tagger needs it. */
export interface CatalogTarget {
  name: string;
  kind: 'club' | 'league';
  /** A club's domestic league, which may be outside the catalog, or a league's country. */
  detail: string;
}

/** What a story is about, as catalog names. */
export interface Tag {
  club: string;
  competition: string;
}

// Letters NFD doesn't split into a base letter and a mark.
const FOLDS: Record<string, string> = {
  ø: 'o',
  Ø: 'O',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  ß: 'ss',
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ı: 'i',
};

/** Folds diacritics and curly quotes but keeps case: "Nice" is a club, "nice" is a word. */
export const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[øØæÆœŒßłŁđĐı]/g, (c) => FOLDS[c] ?? c)
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”„″]/g, '"');

/** A regex source that matches `name` literally, with any run of whitespace between its words. */
export const toPattern = (name: string): string =>
  name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/ /g, '\\s+');

/**
 * Builds a matcher that lists the catalog targets a text names, in order, by name or alias. It
 * compiles one regex for every name and alias, so matching a text is one regex scan however big
 * the catalog is. At one position the longer name wins, so "Inter Milan" beats "Milan".
 */
export const createNameMatcher = (
  targets: CatalogTarget[],
): ((text: string) => CatalogTarget[]) => {
  // Normalized name → target. null marks a NOT_CLUBS name: matched, then ignored.
  const byName = new Map<string, CatalogTarget | null>();
  for (const target of targets) byName.set(normalize(target.name), target);
  for (const target of targets) {
    for (const alias of ALIASES[target.name] ?? []) {
      const key = normalize(alias);
      if (!byName.has(key)) byName.set(key, target);
    }
  }
  for (const name of NOT_CLUBS) byName.set(normalize(name), null);

  const alternatives = [...byName.keys()].sort((a, b) => b.length - a.length).map(toPattern);
  const matcher = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}])`,
    'gu',
  );

  return (text) =>
    [...normalize(text).matchAll(matcher)]
      .map((match) => byName.get(match[0].replace(/\s+/g, ' ')))
      .filter((target) => target != null);
};

/**
 * Builds the tagger for a catalog. The club is the first club named in the title, else the first
 * named in the summary; with neither, the tagger returns null. The competition is the first league
 * named in the title, else in the summary, else the club's `detail`.
 */
export const createTagger = (targets: CatalogTarget[]): ((item: FeedItem) => Tag | null) => {
  const named = createNameMatcher(targets);
  return (item) => {
    const inTitle = named(item.title);
    const inSummary = named(item.summary);
    const club = inTitle.find((t) => t.kind === 'club') ?? inSummary.find((t) => t.kind === 'club');
    if (!club) return null;
    const league =
      inTitle.find((t) => t.kind === 'league') ?? inSummary.find((t) => t.kind === 'league');
    return { club: club.name, competition: league?.name ?? club.detail };
  };
};

/** Narrows `follow_targets` rows read from the database into catalog targets. */
export const parseTargets = (rows: unknown): CatalogTarget[] => {
  if (!Array.isArray(rows)) throw new Error('follow_targets: expected rows');
  return rows.map((row: unknown) => {
    const { name, kind, detail } = (row ?? {}) as Record<string, unknown>;
    if (
      typeof name !== 'string' ||
      (kind !== 'club' && kind !== 'league') ||
      typeof detail !== 'string'
    ) {
      throw new Error(`follow_targets: unexpected row ${JSON.stringify(row)}`);
    }
    return { name, kind, detail };
  });
};
