import { equal } from 'node:assert/strict';
import { createPlayerIndex, type Player, type PlayerMatch } from './players.ts';
import type { CatalogTarget } from './tagger.ts';

const CLUBS = [
  'Arsenal',
  'Aston Villa',
  'Bayer Leverkusen',
  'Borussia Dortmund',
  'Brentford',
  'Everton',
  'Liverpool',
  'Manchester City',
  'Manchester United',
  'Napoli',
  'Newcastle United',
  'Juventus',
  'RB Leipzig',
  'Real Madrid',
];
const TARGETS: CatalogTarget[] = [
  ...CLUBS.map((name): CatalogTarget => ({ name, kind: 'club', detail: 'League' })),
  { name: 'Premier League', kind: 'league', detail: 'England' },
];

// Named the way API-Football names them.
const PLAYERS: Player[] = [
  { id: 1, name: 'R. Gravenberch', club: 'Liverpool' },
  { id: 2, name: 'V. van Dijk', club: 'Liverpool' },
  { id: 3, name: 'A. Mac Allister', club: 'Liverpool' },
  { id: 4, name: 'Alisson Becker', club: 'Liverpool' },
  { id: 5, name: 'Endrick', club: 'Real Madrid' },
  { id: 6, name: 'Vinícius Júnior', club: 'Real Madrid' },
  { id: 7, name: 'J. Bellingham', club: 'Real Madrid' },
  { id: 8, name: 'J. Bellingham', club: 'Borussia Dortmund' },
  { id: 9, name: 'K. Schade', club: 'Brentford' },
  { id: 10, name: 'B. White', club: 'Arsenal' },
  { id: 11, name: 'D. Rice', club: 'Arsenal' },
  { id: 12, name: 'A. Young', club: 'Everton' },
  { id: 13, name: 'J. Trafford', club: 'Manchester City' },
  { id: 14, name: 'D. Raum', club: 'RB Leipzig' },
  { id: 15, name: 'T. Abraham', club: 'Aston Villa' },
  { id: 16, name: 'B. Barcola', club: 'Liverpool' },
  { id: 17, name: 'M. Tillman', club: 'Bayer Leverkusen' },
  { id: 18, name: 'J. Green', club: 'Everton' },
  { id: 19, name: 'A. Güler', club: 'Real Madrid' },
  { id: 20, name: 'R. Aït-Nouri', club: 'Manchester City' },
  { id: 21, name: 'L. Shaw', club: 'Manchester United' },
  { id: 22, name: 'L. Martínez', club: 'Manchester United' },
  { id: 23, name: 'E. Martínez', club: 'Aston Villa' },
  { id: 24, name: 'L. Hall', club: 'Newcastle United' },
  { id: 25, name: 'W. Saliba', club: 'Arsenal' },
  { id: 26, name: 'R. Calafiori', club: 'Arsenal' },
  { id: 27, name: 'M. Ødegaard', club: 'Arsenal' },
  { id: 28, name: 'K. De Bruyne', club: 'Napoli' },
  { id: 29, name: 'Richarlison', club: 'Tottenham Hotspur' },
  { id: 30, name: 'A. Garnacho', club: 'Aston Villa' },
];
const index = createPlayerIndex(PLAYERS, TARGETS);

// The player's id, so a failure names who was found.
const idOf = (match: PlayerMatch) => (typeof match === 'string' ? match : match.id);
const find = (headline: string) => idOf(index.find(headline));
const player = (id: number) => PLAYERS.find((p) => p.id === id)!;

Deno.test('an abbreviated name matches by surname, alone or after the first name', () => {
  equal(
    find('Bundesliga interest in Gravenberch grows as Leipzig inquire about Liverpool star'),
    1,
  );
  equal(
    find(
      'Liverpool star Ryan Gravenberch reaches decision on joining Chelsea and chance of transfer revealed',
    ),
    1,
  );
});

Deno.test('a surname with a particle matches with the particle in either case', () => {
  equal(
    find('Liverpool make crucial Virgil van Dijk transfer decision ahead of January window'),
    2,
  );
  equal(find("Ben Jacobs Drops Update on Van Dijk's Liverpool Future as Rival Contact Made"), 2);
  equal(find('Ben Jacobs Issues New Liverpool Contract Update on Alexis Mac Allister'), 3);
  equal(find('Liverpool offer Mac Allister new deal - Thursday’s gossip'), 3);
});

Deno.test('an unabbreviated name matches whole, and by its distinctive words', () => {
  equal(find('Endrick asks to leave Real Madrid - Friday’s gossip'), 5);
  equal(find('Alisson Becker weighs Liverpool future'), 4);
  equal(find('Alisson weighs Liverpool future'), 4);
  equal(find('Real Madrid open to offers for Vinicius'), 6);
  // "Júnior" is a suffix, not a name of its own.
  equal(find('Junior winger joins Everton'), 'unmatched');
});

Deno.test('matching folds diacritics', () => {
  equal(find("Guler finding his groove in Real Madrid's La Liga title chase"), 19);
  equal(find('Juventus eye Man City outcast Aït-Nouri after Cabal blow'), 20);
  equal(find('Juventus eye Man City outcast Ait-Nouri after Cabal blow'), 20);
});

Deno.test('when a surname fits several players, the club named in the headline picks one', () => {
  equal(
    find(
      'Liverpool join Man Utd in race for Jobe Bellingham as star makes decision on Dortmund exit',
    ),
    8,
  );
  equal(find('Man Utd reach big decision on Martinez contract clause as Barcelona go cold'), 22);
});

Deno.test('then the first name’s initial, and if neither picks one the story is skipped', () => {
  equal(find('Emiliano Martinez weighs a Saudi offer'), 23);
  equal(
    find('Jobe Bellingham reaches decision on joining Liverpool or Man Utd as scouting ramps up'),
    'ambiguous',
  );
});

Deno.test('the first player named wins', () => {
  equal(
    find(
      "'Everyone wants consistency every three or four days!' - Virgil van Dijk challenges £123m Liverpool star Bradley Barcola",
    ),
    2,
  );
});

Deno.test('a player the headline only compares someone to is not who it is about', () => {
  equal(
    find("Liverpool have signed 'next Virgil van Dijk' who's 'more ready' than William Saliba"),
    'unmatched',
  );
  equal(
    find(
      "Manchester United in talks for 'the next Riccardo Calafiori' to be Mauricio Pochettino's first signing: report",
    ),
    'unmatched',
  );
  // A bare "next" is the player's own next move.
  equal(
    find(
      "'Contact made' for next Garnacho transfer as Romano gives Chelsea 'guarantee' on Aston Villa escape",
    ),
    30,
  );
});

Deno.test('players in an opening "Forget …:" or "Mix of …:" aside are not who it is about', () => {
  equal(
    find('Mix of Odegaard and De Bruyne: Arsenal Eyeing 27 G/A Star in Bargain Move'),
    'unmatched',
  );
  equal(find('Forget Richarlison: Man Utd Discuss Deal to Sign Ivan Toney Instead'), 'unmatched');
  // A player named after the aside still counts.
  equal(find('Forget Richarlison: Napoli move for Calafiori'), 26);
});

Deno.test('in a Title Case headline only full names count', () => {
  // "Green" follows a capitalized word, so it isn't J. Green; Kevin Schade is a full name.
  equal(find('Arsenal Get Green Light to Sign Kevin Schade as Contract Decision Made'), 9);
  equal(find('Shaw Upgrade Latest: Man Utd Target January Move For Raum'), 'unmatched');
  equal(find('Arsenal Dealt Blow in Race For Endrick as European Giants Take Lead'), 5);
});

Deno.test('a surname inside another proper name is not the player', () => {
  equal(find('Away fans fill Old Trafford for the cup tie'), 'unmatched');
  equal(find('Spurs fans return to White Hart Lane for a farewell'), 'unmatched');
  equal(
    find('Man Utd transfer news: David Raum reacts to RB Leipzig offer to stop Old Trafford move'),
    14,
  );
});

Deno.test('a word of a catalog name is not a first name', () => {
  // "League" has L. Hall's initial, but it's the league's name.
  equal(
    find(
      'Cesc Fabregas, Sol Campbell join Premier League Hall of Fame: Ninth ex-Arsenal players in exclusive club',
    ),
    'unmatched',
  );
  equal(
    find(
      'Lewis Hall: Two reasons for Liverpool final decision on signing Newcastle star revealed with deal signed',
    ),
    24,
  );
});

Deno.test('a possessive before the surname still leaves it standing alone', () => {
  equal(find('Napoli join Juventus in race for Aston Villa’s Abraham'), 15);
});

Deno.test('surnames that are everyday words need the first name to open a headline', () => {
  equal(find('Young winger joins Everton on loan'), 'unmatched');
  equal(find('Green light for Arsenal to sign Schade'), 9);
  equal(find('Declan Rice signs new Arsenal deal'), 11);
  // Elsewhere, case tells them apart.
  equal(find('Arsenal boosted as Rice commits his future'), 11);
  equal(find('Arsenal eye rice-farming investor'), 'unmatched');
  // A surname that isn't an everyday word can open a headline.
  equal(find('Tillman linked with Manchester United move as Pochettino reunion beckons'), 17);
});

Deno.test('the full name is the headline’s first name and the API surname', () => {
  equal(
    index.fullName(
      'Liverpool star Ryan Gravenberch reaches decision on joining Chelsea',
      player(1),
    ),
    'Ryan Gravenberch',
  );
  equal(
    index.fullName('Liverpool make crucial Virgil Van Dijk transfer decision', player(2)),
    'Virgil van Dijk',
  );
  equal(index.fullName('Güler’s Real Madrid future: Arda Güler stays', player(19)), 'Arda Güler');
  equal(index.fullName('Bundesliga interest in Gravenberch grows', player(1)), null);
  // Another player's full name in the headline isn't his.
  equal(index.fullName('Virgil van Dijk praises Gravenberch', player(1)), null);
  equal(index.fullName('Alisson Becker weighs Liverpool future', player(4)), null);
});
