import { deepStrictEqual, equal, notEqual } from 'node:assert/strict';
import { createPlayerIndex, type Player } from './players.ts';
import {
  aboutAGame,
  aboutOwnPlayers,
  buildReports,
  type RumorStory,
  type StoredThread,
  stanceOf,
  threadKey,
  threadUpdates,
  toReportRows,
  toThreadRows,
  windowOf,
} from './rumors.ts';
import type { CatalogTarget } from './tagger.ts';

const CLUBS = ['Bayern Munich', 'Borussia Dortmund', 'Chelsea', 'Liverpool', 'Manchester United'];
const TARGETS = CLUBS.map((name): CatalogTarget => ({ name, kind: 'club', detail: 'League' }));
const PLAYERS: Player[] = [
  { id: 1145, name: 'R. Gravenberch', club: 'Liverpool' },
  { id: 2001, name: 'R. Ngumoha', club: 'Liverpool' },
  { id: 3001, name: 'J. Bellingham', club: 'Real Madrid' },
  { id: 3002, name: 'J. Bellingham', club: 'Borussia Dortmund' },
];
const players = createPlayerIndex(PLAYERS, TARGETS);

const story = (published_at: string, headline: string, club: string): RumorStory => ({
  url: `https://example.com/${published_at}`,
  headline,
  club,
  published_at,
  source_id: 'source-1',
  lead: [],
});

const stance = (headline: string) => {
  const { stance, stage } = stanceOf(headline);
  return `${stance} ${stage}`;
};

Deno.test('a headline that names a window decides it, else the month it was published', () => {
  equal(
    windowOf('Everton lining up January move for Ligue 1 winger', '2026-07-10T09:00:00Z'),
    'january',
  );
  equal(
    windowOf(
      'Liverpool defender attracting interest from Italy as summer move looks more realistic',
      '2026-12-05T09:00:00Z',
    ),
    'summer',
  );
  equal(windowOf('Liverpool submit offer', '2026-12-05T09:00:00Z'), 'january');
  equal(windowOf('Liverpool submit offer', '2027-01-31T23:59:00Z'), 'january');
  equal(windowOf('Liverpool submit offer', '2027-02-01T00:00:00Z'), 'summer');
  equal(windowOf('Liverpool submit offer', '2027-08-31T23:59:00Z'), 'summer');
  equal(windowOf('Liverpool submit offer', '2027-09-01T00:00:00Z'), 'january');
});

Deno.test('denials and disputes come first, whatever else the headline says', () => {
  equal(
    stance('Dortmund target Ebnoutalib has no plans to leave, insists Eintracht Frankfurt chief'),
    'denies null',
  );
  equal(
    stance('Atletico Madrid rule out January sale of Ademola Lookman amid Serie A interest'),
    'denies null',
  );
  equal(
    stance('Arsenal Dealt Blow in Race For Endrick as European Giants Take Lead'),
    'disputes null',
  );
  equal(
    stance('Arsenal suffer major transfer setback as Barcelona target £100m-rated forward'),
    'disputes null',
  );
});

Deno.test('a new contract or an extension denies a move', () => {
  for (const headline of [
    'Declan Rice signs new Arsenal deal',
    'Trey Nyoni signs new long-term Liverpool contract',
    'Luke Chambers signs new Liverpool FC contract',
    'Gallery: Trey Nyoni commits future to LFC by signing new deal',
    'Manchester United extend Fernandes contract until 2028 to stop free transfer',
    "Newcastle Extends Dan Burn's Contract; Joe Willock Next",
  ]) {
    equal(stance(headline), 'denies null', headline);
  }
});

Deno.test('an agreed fee and a confirmed move set their stages', () => {
  equal(
    stance(
      'Liverpool: Rio Ngumoha could join Bayern Munich on two conditions after agreement was reached',
    ),
    'fee_agreed fee_agreed',
  );
  equal(
    stance('Here we go: Chelsea and Bournemouth agree terms for Alex Scott'),
    'confirms fee_agreed',
  );
  for (const headline of [
    'Chelsea complete the signing of a Brazilian forward',
    'Manchester United have completed the £74m signing of Benjamin Sesko',
    'Real Madrid confirm signing of Trent Alexander-Arnold',
    'Chelsea announce the signing of Jamie Gittens from Borussia Dortmund',
    'Jean-Philippe Mateta completes £40m move to Tottenham',
    'Liverpool seal £100m transfer of Alexander Isak',
    'Jarell Quansah signs for Bayer Leverkusen',
    'Arsenal youngster joins Championship side Hull City on loan',
    'Winger joins Brighton on a permanent deal',
    'Endrick unveiled as Lyon player',
    'Marcus Rashford officially joins Barcelona',
    'OFFICIAL: Chelsea sign Estevao',
    "It's official: Florian Wirtz is a Liverpool player",
  ]) {
    equal(stance(headline), 'confirms signed', headline);
  }
});

Deno.test('a hedged move is not a confirmed one', () => {
  equal(
    stance('AC Milan join race for Tottenham defender Udogie ahead of January window'),
    'supports interest',
  );
  equal(stance('Barcelona joins race for Premier League star'), 'supports interest');
  equal(stance('Report André targeted by official €15m Napoli offer'), 'new_detail talks');
  equal(
    stance(
      'Liverpool could hijack Chelsea in January to seal TRIPLE deal with one close to being completed',
    ),
    'supports null',
  );
  equal(stance('Chelsea set to complete signing of Brazilian forward'), 'supports null');
  equal(stance('Tottenham could seal Mateta move in January'), 'supports null');
  equal(stance('Nico Paz to sign for Real Madrid in the summer'), 'supports null');
  equal(stance('Isak reveals he almost signed for Arsenal'), 'supports null');
  equal(stance('Sesko, signed for £74m, faces a fight for his place'), 'supports null');
});

Deno.test('words that only sound like a signing are not one', () => {
  // Real headlines from the dry run against December 2026's stories.
  for (const headline of [
    'Bruno Fernandes joins exclusive club after match-winning display',
    'Man City need a new keeper? Donnarumma warning signs were there all along…',
    'Invincible forever! Sol Campbell joins Premier League Hall of Fame as Arsenal & Tottenham icon officially inducted into exclusive club',
    'Florian Wirtz transformation complete as Liverpool problem persists under Andoni Iraola',
    'Chelsea 2-1 Crystal Palace: Estevao completes stunning stoppage-time turnaround',
    '100-goal Patrik Schick and Ezequiel Fernández seal Leverkusen comeback in Dortmund',
    'Nico Paz: Man Utd to accelerate superstar signing and humble Real Madrid',
    'Bruno Fernandes DEAL DONE as superstar replacement picks Man Utd over Real Madrid',
    'Man Utd reach decision on signing Richarlison in January after Tottenham star sanctions deal',
  ]) {
    notEqual(stanceOf(headline).stance, 'confirms', headline);
  }
});

Deno.test('talks, then interest, then plain support', () => {
  equal(stance('Arsenal already in formal talks to sign top Serie A star'), 'new_detail talks');
  equal(
    stance('Liverpool submit offer as Fabrizio Romano confirms unexpected deal now possible'),
    'new_detail talks',
  );
  equal(stance('Juventus eye Man City outcast Aït-Nouri after Cabal blow'), 'supports interest');
  equal(stance('Chelsea’s Malo Gusto attracting major Serie A interest'), 'supports interest');
  equal(
    stance('Richarlison reaches decision on joining Man Utd from Tottenham in January'),
    'supports null',
  );
});

// Real headlines and opening paragraphs from the first week of December 2026.
const withLead = (headline: string, opening: string) => {
  const { stance, stage } = stanceOf(headline, [opening, 'A later paragraph has rejected bids.']);
  return `${stance} ${stage}`;
};

Deno.test('the article places a story, and the headline only when the article doesn’t', () => {
  equal(
    withLead(
      'Arsenal reach decision on Max Dowman loan in January with one club leading race',
      'Arsenal are ready to allow Max Dowman to leave the Emirates Stadium on loan in January with West Ham and Stoke interested, according to reports.',
    ),
    'supports interest',
  );
  equal(
    withLead(
      'Newcastle ignite move for Uzbek sensation with same agent as Khusanov',
      'Newcastle United have joined the packed race for exciting Ukbek defender Mukhammadaziz Ruziboev, with TEAMtalk understanding that the Magpies have already made contact over a move.',
    ),
    'new_detail talks',
  );
  equal(
    withLead(
      'Fresh Italian report clarifies Chelsea’s stance on Palestra transfer',
      'Despite rumours that Chelsea are already open to selling Marco Palestra, Italian journalist Nicolò Schira insists the 21-year-old is not for sale.',
    ),
    'denies null',
  );
  equal(
    withLead(
      'Arsenal already in formal talks to sign top Serie A star',
      'Arsenal are keeping tabs on the midfielder.',
    ),
    'supports interest',
  );
  equal(
    withLead(
      'Arsenal already in formal talks to sign top Serie A star',
      'Arsenal play Chelsea on Saturday.',
    ),
    'new_detail talks',
  );
});

Deno.test('an agreed fee the article shows is a new contract denies the move', () => {
  equal(
    withLead(
      'Liverpool: Romano reveals agreement reached with ‘midfielder set to sign’ in potential TRIPLE DEAL',
      'Fabrizio Romano has confirmed that Liverpool have reached an ‘agreement’ with young midfielder Trey Nyoni over a contract extension.',
    ),
    'denies null',
  );
});

Deno.test('the article never confirms a move, and only what’s done denies one', () => {
  const NONE = 'Arsenal news';
  equal(
    withLead(NONE, 'Liverpool have completed the signing of Ezra Mayers from Burnley.'),
    'supports null',
  );
  equal(
    withLead(NONE, 'Liverpool have agreed a fee with Burnley for Ezra Mayers.'),
    'supports null',
  );
  for (const opening of [
    'Liverpool could reportedly have a chance to sign Estevao in 2027 because he is ‘highly unlikely’ to sign a new Chelsea contract.',
    'A report has revealed whether Virgil van Dijk, in the last year of his contract at Liverpool, intends to sign a new deal or not.',
    'Manchester United have activated the one-year option in the contract of Bruno Fernandes, though this does NOT rule out a sale in 2027.',
    'Liverpool have been in talks over a new contract for Alexis Mac Allister, with Ben Jacobs issuing an update on the status of negotiations.',
    'Yeremy Pino has come under criticism, with former Manchester United chief scout Mick Brown claiming the winger has let the club down.',
    'Arsenal are reconsidering their plans to sign a new right-back, with Mikel Arteta keen to retain Ben White.',
  ]) {
    equal(withLead(NONE, opening), 'supports null', opening);
  }
  equal(
    withLead(
      NONE,
      'Tottenham have secured the long-term future of Luca Williams-Barnett after the winger rejected approaches from Paris Saint-Germain, Barcelona and Chelsea.',
    ),
    'denies null',
  );
});

Deno.test(
  'the article’s opening paragraph can look ahead to a window the headline doesn’t name',
  () => {
    const lead = (opening: string) => [opening, 'He joined in January.'];
    const MERET =
      'Juventus are ready to make a move for Alex Meret, who looks set to leave Napoli as a free agent next summer.';
    equal(
      windowOf(
        'Juventus ready to swoop for Napoli’s Meret on a free',
        '2026-11-30T09:00:00Z',
        lead(MERET),
      ),
      'summer',
    );
    equal(
      windowOf('Juventus plot January swoop for Meret', '2026-11-30T09:00:00Z', lead(MERET)),
      'january',
    );
    equal(
      windowOf(
        'Arsenal reach decision on Max Dowman',
        '2027-03-01T09:00:00Z',
        lead(
          'Arteta has confirmed whether Max Dowman will be loaned out in the upcoming January transfer window.',
        ),
      ),
      'january',
    );
    // "This summer" looks back in December; naming both windows names neither.
    equal(
      windowOf(
        'Forest tried to sign Nyoni',
        '2026-12-04T09:00:00Z',
        lead('Forest tried to sign him in this summer’s window.'),
      ),
      'january',
    );
    equal(
      windowOf(
        'Paz stays at Como',
        '2027-03-01T09:00:00Z',
        lead('Paz will not leave in the upcoming January window, but could next summer.'),
      ),
      'summer',
    );
  },
);

// Real headlines from the first week of December 2026.
const STORIES = [
  story(
    '2026-12-05T08:24:06Z',
    'Liverpool star Ryan Gravenberch reaches decision on joining Chelsea and chance of transfer revealed',
    'Liverpool',
  ),
  story(
    '2026-12-04T16:39:58Z',
    'Ryan Gravenberch reaches decision on leaving Liverpool after Chelsea show interest',
    'Liverpool',
  ),
  story(
    '2026-12-03T15:20:13Z',
    'Chelsea aim to pounce for Liverpool star Gravenberch as Iraola makes thoughts clear',
    'Chelsea',
  ),
  story(
    '2026-12-01T19:48:00Z',
    'Liverpool may sell Ryan Gravenberch, Bundesliga move tipped for winter or summer',
    'Liverpool',
  ),
  story(
    '2026-12-02T12:15:14Z',
    'Rio Ngumoha Holds Bayern Munich Transfer Talks as Liverpool Respond',
    'Bayern Munich',
  ),
  story(
    '2026-12-04T17:55:59Z',
    'Liverpool: Rio Ngumoha could join Bayern Munich on two conditions after agreement was reached',
    'Liverpool',
  ),
  story(
    '2026-12-05T12:33:50Z',
    'Jobe Bellingham reaches decision on joining Liverpool or Man Utd as scouting ramps up',
    'Liverpool',
  ),
  story(
    '2026-12-04T09:00:00Z',
    'Man Utd: Neville dejected after hearing who Pochettino is looking to sign in January',
    'Manchester United',
  ),
];

Deno.test('stories become one thread per player, club and window', () => {
  const { drafts, news, unmatched, ambiguous } = buildReports(STORIES, players, new Map());
  // Neville and Pochettino are in no squad.
  deepStrictEqual(news, [{ url: 'https://example.com/2026-12-04T09:00:00Z', why: 'nobody' }]);
  equal(unmatched, 0);
  equal(ambiguous, 1);
  const threads = toThreadRows(drafts, players).toSorted((a, b) =>
    threadKey(a).localeCompare(threadKey(b)),
  );
  deepStrictEqual(threads, [
    {
      player_id: 1145,
      club: 'Chelsea',
      transfer_window: 'january',
      direction: 'inbound',
      // His Liverpool headlines give the full name.
      title: 'Ryan Gravenberch',
      summary: STORIES[2].headline,
    },
    {
      player_id: 1145,
      club: 'Liverpool',
      transfer_window: 'january',
      direction: 'outbound',
      title: 'Ryan Gravenberch',
      summary: STORIES[0].headline,
    },
    {
      player_id: 1145,
      club: 'Liverpool',
      transfer_window: 'summer',
      direction: 'outbound',
      title: 'Ryan Gravenberch',
      summary: STORIES[3].headline,
    },
    {
      player_id: 2001,
      club: 'Bayern Munich',
      transfer_window: 'january',
      direction: 'inbound',
      title: 'Rio Ngumoha',
      summary: STORIES[4].headline,
    },
    {
      player_id: 2001,
      club: 'Liverpool',
      transfer_window: 'january',
      direction: 'outbound',
      title: 'Rio Ngumoha',
      summary: STORIES[5].headline,
    },
  ]);

  // Stored, each thread has an id; its reports carry it.
  const ids = new Map(threads.map((thread, i) => [threadKey(thread), `t${i}`]));
  const reports = toReportRows(drafts, ids);
  deepStrictEqual(
    reports.map(({ thread_id, stance, stage, url }) => ({ thread_id, stance, stage, url })),
    [
      { thread_id: 't1', stance: 'supports', stage: null, url: STORIES[0].url },
      { thread_id: 't1', stance: 'supports', stage: 'interest', url: STORIES[1].url },
      { thread_id: 't0', stance: 'supports', stage: null, url: STORIES[2].url },
      { thread_id: 't2', stance: 'supports', stage: null, url: STORIES[3].url },
      { thread_id: 't3', stance: 'new_detail', stage: 'talks', url: STORIES[4].url },
      { thread_id: 't4', stance: 'fee_agreed', stage: 'fee_agreed', url: STORIES[5].url },
    ],
  );

  // Nothing to change once they're written, so a rerun writes nothing.
  const stored: StoredThread[] = threads.map((thread, i) => ({ id: `t${i}`, ...thread }));
  deepStrictEqual(threadUpdates(stored, reports, players), []);
});

Deno.test(
  'a later full name upgrades an abbreviated title; the newest claim is the summary',
  () => {
    const thread: StoredThread = {
      id: 't0',
      player_id: 1145,
      club: 'Chelsea',
      transfer_window: 'january',
      title: 'R. Gravenberch',
      summary: STORIES[2].headline,
    };
    const stored = {
      thread_id: 't0',
      url: STORIES[2].url,
      claim: STORIES[2].headline,
      published_at: STORIES[2].published_at,
    };
    // Published before the stored report, but read later.
    const late = {
      thread_id: 't0',
      url: 'https://example.com/late',
      claim: 'Chelsea plot Ryan Gravenberch move',
      published_at: '2026-12-01T10:00:00Z',
    };
    const newer = {
      ...late,
      url: 'https://example.com/newer',
      published_at: '2026-12-06T10:00:00Z',
    };

    deepStrictEqual(threadUpdates([thread], [stored, late], players), [
      { id: 't0', title: 'Ryan Gravenberch', summary: STORIES[2].headline },
    ]);
    deepStrictEqual(threadUpdates([thread], [stored, newer], players), [
      { id: 't0', title: 'Ryan Gravenberch', summary: newer.claim },
    ]);
    // A full title stays, and a thread with no reports in the window is left alone.
    const upgraded = { ...thread, title: 'Ryan Gravenberch' };
    deepStrictEqual(threadUpdates([upgraded], [stored], players), []);
    deepStrictEqual(threadUpdates([upgraded], [], players), []);
  },
);

Deno.test('a full name in any of the player’s threads titles them all', () => {
  const chelsea: StoredThread = {
    id: 't0',
    player_id: 1145,
    club: 'Chelsea',
    transfer_window: 'january',
    title: 'R. Gravenberch',
    summary: STORIES[2].headline,
  };
  const liverpool: StoredThread = {
    ...chelsea,
    id: 't1',
    club: 'Liverpool',
    title: 'Ryan Gravenberch',
    summary: STORIES[1].headline,
  };
  const report = (thread_id: string, { url, headline, published_at }: RumorStory) => ({
    thread_id,
    url,
    claim: headline,
    published_at,
  });
  deepStrictEqual(
    threadUpdates(
      [chelsea, liverpool],
      [report('t0', STORIES[2]), report('t1', STORIES[1])],
      players,
    ),
    [{ id: 't0', title: 'Ryan Gravenberch', summary: STORIES[2].headline }],
  );
});

Deno.test('a story about one club’s performance near its game is about the game', () => {
  const kickoffs = new Map([['Liverpool', [Date.parse('2026-12-06T17:30:00Z')]]]);
  const about = (headline: string, lead: string[], published_at = '2026-12-07T09:00:00Z') =>
    aboutAGame({ ...story(published_at, headline, 'Liverpool'), lead }, players, kickoffs);
  const headline = 'Slot explains Ryan Gravenberch decision';
  const lead = [
    'Arne Slot praised the performance of Ryan Gravenberch against Liverpool’s rivals.',
  ];
  equal(about(headline, lead), true);
  // Up to 3 days before or after the game.
  equal(about(headline, lead, '2026-12-03T18:00:00Z'), true);
  equal(about(headline, lead, '2026-12-09T18:00:00Z'), false);
  // It needs the word.
  equal(about(headline, ['Arne Slot praised Ryan Gravenberch.']), false);
  // Only one club, and only its players.
  equal(about(headline, [`${lead[0]} Chelsea are interested.`]), false);
  equal(about(headline, [`${lead[0]} Jude Bellingham watched on.`]), false);
  // A club without a game near the story.
  const quiet = { ...story('2026-12-07T09:00:00Z', 'Chelsea performance review', 'Chelsea'), lead };
  equal(
    aboutAGame({ ...quiet, lead: ['Chelsea’s performance was poor.'] }, players, kickoffs),
    false,
  );
});

Deno.test('a story about a game gets no report, and comes back as news', () => {
  const kickoffs = new Map([['Liverpool', [Date.parse('2026-12-06T17:30:00Z')]]]);
  const game = {
    ...story(
      '2026-12-07T09:00:00Z',
      'Liverpool told Gravenberch must leave after Chelsea performance',
      'Liverpool',
    ),
    lead: ['Gravenberch’s performance was poor, and Liverpool want him gone.'],
  };
  const solo = { ...game, headline: 'Liverpool told Gravenberch must leave after his performance' };
  // Chelsea named: not one club, so it's still a rumor.
  equal(buildReports([game], players, kickoffs).drafts.length, 1);
  const { drafts, news } = buildReports([solo], players, kickoffs);
  equal(drafts.length, 0);
  deepStrictEqual(news, [{ url: solo.url, why: 'game' }]);
});

Deno.test('a story about one club’s own players’ return, performance or rating is news', () => {
  const about = (headline: string, lead: string[]) =>
    aboutOwnPlayers({ ...story('2026-12-07T09:00:00Z', headline, 'Liverpool'), lead }, players);
  const opening = 'Liverpool have been without Ryan Gravenberch for three weeks.';
  equal(about('Slot gives Gravenberch return date', [opening]), true);
  equal(about('Gravenberch earns top rating for Liverpool', [opening]), true);
  equal(about('Liverpool hail Gravenberch performance', [opening]), true);
  // A move back to a club outside the catalog reads the same: the cost of "return".
  equal(
    about('Liverpool may sell Ryan Gravenberch, Bundesliga return tipped for winter or summer', []),
    true,
  );
  // Those words exactly.
  equal(about('Gravenberch returns to Liverpool training', [opening]), false);
  equal(about('Gravenberch ratings: Liverpool star shines', [opening]), false);
  // One club, and only its players.
  equal(about('Gravenberch return date set', [`${opening} Chelsea are watching.`]), false);
  equal(about('Gravenberch return date set', [`${opening} Jude Bellingham is back too.`]), false);
  // No game needed, unlike aboutAGame.
  const { news } = buildReports(
    [
      {
        ...story('2026-12-07T09:00:00Z', 'Slot gives Gravenberch return date', 'Liverpool'),
        lead: [opening],
      },
    ],
    players,
    new Map(),
  );
  deepStrictEqual(news, [{ url: 'https://example.com/2026-12-07T09:00:00Z', why: 'own-players' }]);
});

Deno.test('a new contract for a player in the story club’s squad is news', () => {
  const build = (headline: string, club: string, lead: string[] = []) =>
    buildReports([{ ...story('2026-12-07T09:00:00Z', headline, club), lead }], players, new Map());
  deepStrictEqual(build('Liverpool: Ryan Gravenberch signs new five-year deal', 'Liverpool').news, [
    { url: 'https://example.com/2026-12-07T09:00:00Z', why: 'contract' },
  ]);
  deepStrictEqual(
    build('Liverpool make Gravenberch decision', 'Liverpool', [
      'Liverpool are set to tie Ryan Gravenberch down, and he has committed his future to the club. Chelsea had been keen.',
    ]).news,
    [{ url: 'https://example.com/2026-12-07T09:00:00Z', why: 'contract' }],
  );
  // In the opening paragraph, only a contract already signed.
  equal(
    build('Liverpool reach Gravenberch decision', 'Liverpool', [
      'Chelsea could sign Ryan Gravenberch because he is highly unlikely to sign a new Liverpool contract.',
    ]).drafts.length,
    1,
  );
  // Another club's player is still a move, and an old extension further down doesn't count.
  equal(
    build('Chelsea want Ryan Gravenberch, who signed a new deal last year', 'Chelsea').drafts
      .length,
    1,
  );
  equal(
    build('Liverpool open to selling Ryan Gravenberch', 'Liverpool', [
      'Liverpool would listen to offers for Ryan Gravenberch in January.',
      'Gravenberch extended his contract in 2025.',
    ]).drafts.length,
    1,
  );
});
