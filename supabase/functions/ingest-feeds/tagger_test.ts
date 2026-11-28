import { deepStrictEqual, equal } from 'node:assert/strict';
import { ALIASES } from './aliases.ts';
import type { FeedItem } from './feed.ts';
import { type CatalogTarget, createTagger } from './tagger.ts';

// The real catalog, read from the migration that loads it.
const CATALOG_SQL = await Deno.readTextFile(
  new URL('../../migrations/20261127000500_add_clubs_and_leagues.sql', import.meta.url),
);
const CATALOG: CatalogTarget[] = [
  ...CATALOG_SQL.matchAll(/\('([^']+)', '[^']+', '(club|league)', '([^']+)'\)/g),
].map(([, name, kind, detail]) => ({ name, kind: kind as CatalogTarget['kind'], detail }));

const tag = createTagger(CATALOG);
const item = (title: string, summary = ''): FeedItem => ({
  title,
  summary,
  url: 'https://example.com/story',
  publishedAt: null,
});

Deno.test('the catalog fixture holds the 111 clubs and 6 leagues', () => {
  equal(CATALOG.filter((t) => t.kind === 'club').length, 111);
  equal(CATALOG.filter((t) => t.kind === 'league').length, 6);
});

Deno.test('every catalog name and alias tags its own target', () => {
  for (const target of CATALOG) {
    for (const name of [target.name, ...(ALIASES[target.name] ?? [])]) {
      if (target.kind === 'club') {
        equal(tag(item(`${name} win again`))?.club, target.name, name);
      } else {
        equal(tag(item(`Arsenal top the ${name}`))?.competition, target.name, name);
      }
    }
  }
});

Deno.test('every alias is keyed by a catalog name', () => {
  const names = new Set(CATALOG.map((t) => t.name));
  deepStrictEqual(
    Object.keys(ALIASES).filter((key) => !names.has(key)),
    [],
  );
});

Deno.test('aliases tag their clubs', () => {
  equal(tag(item('Man Utd draw at home'))?.club, 'Manchester United');
  equal(tag(item('Spurs lose the derby'))?.club, 'Tottenham Hotspur');
  equal(tag(item('PSG cruise into the last 16'))?.club, 'Paris Saint-Germain');
  equal(tag(item('Barça hold on'))?.club, 'Barcelona');
  equal(tag(item('Barca hold on'))?.club, 'Barcelona');
});

Deno.test('matching folds diacritics both ways', () => {
  equal(tag(item('Atletico stun the leaders'))?.club, 'Atlético Madrid');
  equal(tag(item('Bodo/Glimt reach the knockouts'))?.club, 'Bodø/Glimt');
  equal(tag(item('FC Koln sack their coach'))?.club, 'Köln');
});

Deno.test('the longer name wins at the same position', () => {
  equal(tag(item('Inter Milan beat Napoli'))?.club, 'Inter Milan');
  equal(tag(item('Milan beat Napoli'))?.club, 'AC Milan');
  equal(tag(item('Inter Miami sign a striker from Napoli'))?.club, 'Napoli');
  equal(tag(item('Billikens fall at Wake Forest in NCAA second round')), null);
});

Deno.test('matching keeps case, so ordinary words are not clubs', () => {
  equal(tag(item('What a nice goal by the striker')), null);
  equal(tag(item('Nice beat Lens in the south'))?.club, 'Nice');
});

Deno.test('the leftmost club in the title wins', () => {
  equal(tag(item('Chelsea face Barcelona competition for a defender'))?.club, 'Chelsea');
  equal(tag(item('Barcelona and Chelsea chase a defender'))?.club, 'Barcelona');
});

Deno.test('the title wins over the summary, and the summary is the fallback', () => {
  equal(tag(item('Arsenal win', 'Chelsea lose'))?.club, 'Arsenal');
  equal(tag(item('A late winner settles it', 'Chelsea lose at home'))?.club, 'Chelsea');
});

Deno.test('a league named in the text beats the club’s own league', () => {
  deepStrictEqual(tag(item('Arsenal win')), { club: 'Arsenal', competition: 'Premier League' });
  deepStrictEqual(tag(item('Arsenal win', 'A big night in the Champions League')), {
    club: 'Arsenal',
    competition: 'Champions League',
  });
  deepStrictEqual(tag(item('PSV top the table')), {
    club: 'PSV Eindhoven',
    competition: 'Eredivisie',
  });
});

Deno.test('an item naming no catalog club is untagged', () => {
  equal(tag(item('Premier League title race heats up', 'Who will win the league?')), null);
  equal(tag(item('Sporting director leaves Wrexham')), null);
});
