import { equal } from 'node:assert/strict';
import { classify, classifyWithLead, type StoryType } from './classify.ts';

const typeOf = (title: string, summary = ''): StoryType =>
  classify({ title, summary, url: 'https://example.com/story', publishedAt: null });

const withLead = (title: string, ...lead: string[]): StoryType =>
  classifyWithLead(
    { title, summary: '', url: 'https://example.com/story', publishedAt: null },
    lead,
  );

// A match report's opening paragraph, with no move in it.
const MATCH =
  'Lucas Gourna-Douath scored his first Hull goal as the visitors ended Bournemouth’s 12-match unbeaten run with a surprise victory.';

Deno.test('hedged or intent words make a rumor, and win over transfer words', () => {
  equal(typeOf('Chelsea want to sign a new striker'), 'rumor');
  equal(typeOf('Arsenal linked with Serie A winger'), 'rumor');
  equal(typeOf('Liverpool in talks over January move'), 'rumor');
  equal(typeOf('Spurs close to signing a defender'), 'rumor');
  equal(typeOf('Four first-team players set to leave in the summer'), 'rumor');
  equal(typeOf('Newcastle tipped to re-sign former striker'), 'rumor');
  equal(typeOf('Barcelona could move for the playmaker'), 'rumor');
});

Deno.test('either spelling of rumor makes a rumor', () => {
  equal(typeOf('Transfer rumors: Arsenal and the winger'), 'rumor');
  equal(typeOf('Transfer rumours: Arsenal and the winger'), 'rumor');
  equal(typeOf('Real Madrid rumour mill turns to the full-back'), 'rumor');
});

Deno.test('a done or agreed move is a transfer', () => {
  equal(typeOf('Liverpool agree fee for midfielder'), 'transfer');
  equal(typeOf('Chelsea complete the signing of a Brazilian forward'), 'transfer');
  equal(typeOf('Winger joins Brighton on a permanent deal'), 'transfer');
  equal(typeOf('Here we go: defender to Juventus is a done deal'), 'transfer');
});

Deno.test('"could" and "set to" alone are not move words', () => {
  equal(typeOf('Why this festive run could decide the title'), 'news');
  equal(typeOf('Chelsea set to receive a windfall from an old sale'), 'news');
});

Deno.test('headlines with no move words are news', () => {
  equal(typeOf('Midfielder ruled out until the new year with a knee injury'), 'news');
  equal(typeOf('Quiz: name every British player at Real Madrid'), 'news');
  equal(typeOf('Five things we learned from the derby'), 'news');
});

Deno.test('the summary can make a rumor, but not a transfer', () => {
  equal(
    typeOf('A big week for the winger', 'Several clubs are monitoring his situation.'),
    'rumor',
  );
  equal(typeOf('A big week for the winger', 'He joined the club from Porto in 2025.'), 'news');
});

Deno.test('with no article read, the headline decides', () => {
  equal(withLead('Chelsea want to sign a new striker'), 'rumor');
});

Deno.test('a bait headline is news, whatever else it or its article says', () => {
  equal(typeOf('Rio Ngumoha reacts to Bayern Munich links'), 'news');
  equal(typeOf('Arsenal want to sign Nico Paz amid his verdict on Real Madrid return'), 'news');
  equal(typeOf('Saka breaks silence', 'Several clubs are monitoring his situation.'), 'news');
  equal(typeOf('Arsenal fans just like the winger Chelsea want to sign'), 'news');
  // Only those five phrases are bait.
  equal(typeOf('Chelsea want to sign a new striker after his reaction to the snub'), 'rumor');
  equal(typeOf('Chelsea want to sign a new striker who breaks his silence'), 'rumor');
  equal(
    withLead(
      'Van Dijk’s verdict on Liverpool’s January plans',
      'Liverpool are interested in signing Marc Guéhi, and have opened talks with Crystal Palace.',
    ),
    'news',
  );
  equal(
    withLead('Gravenberch’s message to Liverpool', 'Gravenberch has signed for Real Madrid.'),
    'news',
  );
});

Deno.test('the article outweighs the headline', () => {
  // Rumor and transfer words in a headline the article doesn't back.
  equal(withLead('Sunderland in choppy waters as Jaissle eyes ‘big chance’', MATCH), 'news');
  equal(withLead('Juric: ‘Complete Monza performance, difficult to find faults’', MATCH), 'news');
  // A rumor the headline doesn't show.
  equal(
    withLead(
      'Real Madrid star Endrick approaches Arsenal as Romano reveals his ‘clear decision’',
      'Real Madrid star Endrick has reportedly ‘reached out’ to Premier League giants Arsenal over a potential January transfer.',
    ),
    'rumor',
  );
  // A headline "signing" that the article shows is still being chased.
  equal(
    withLead(
      'Arsenal ramp up £75m signing from beleaguered Premier League rival',
      'Arsenal are ‘stepping up their pursuit’ of a £75m-rated star at one of the teams who look likely to be relegated this season.',
    ),
    'rumor',
  );
});

Deno.test(
  'a move done in the opening paragraph is a transfer, unless it is hedged or a race',
  () => {
    const done =
      'Chelsea have completed the signing of the Brazilian forward from Palmeiras for £30m.';
    equal(withLead('Chelsea complete £30m deal', done), 'transfer');
    equal(withLead('A big week for the winger', MATCH, done), 'news');
    equal(
      withLead('Why the winger is everywhere', 'He could have signed for Arsenal before Chelsea.'),
      'news',
    );
    equal(
      withLead(
        'Liverpool join Man Utd in race for Jobe Bellingham',
        'Liverpool have joined Manchester United in the race for Borussia Dortmund star Jobe Bellingham.',
      ),
      'rumor',
    );
  },
);

Deno.test('rumor wording counts beside a move, in the sentence or the headline', () => {
  // Prose uses rumor words for other things.
  equal(
    withLead(
      'Frankfurt win last home game of 2026',
      'Fellow summer signing Lillian Brassier failed to guide his header from a tight angle on target.',
    ),
    'news',
  );
  // The headline names the move; the sentence names the interest.
  equal(
    withLead(
      'Enquiries made: Man United & Chelsea given response after asking about CB transfer',
      'Manchester United and Chelsea have reportedly both enquired about Paris Saint-Germain centre-back Illia Zabarnyi.',
    ),
    'rumor',
  );
});

Deno.test('under a rumor headline, only sure rumor words count without a move', () => {
  // Talks about a red card, and pressure in the title race.
  equal(
    withLead(
      'Virgil van Dijk plans Bradley Barcola talks as Liverpool captain admits there’s ‘no excuse’',
      'Virgil van Dijk admits there is "no excuse" for Liverpool’s dire performance at Chelsea - and will have talks with Bradley Barcola to avoid a repeat of his red card nightmare.',
      'Victory would have moved Liverpool up to second place in the Premier League and ramped up the pressure on runaway leaders Arsenal.',
    ),
    'news',
  );
  equal(
    withLead(
      'Arsenal to scout Como’s Nico Paz and Monza’s Varela',
      'Arsenal will have scouts at Saturday’s meeting between Como and Monza to watch Nico Paz and Varela.',
    ),
    'rumor',
  );
  // A chief scout is a pundit.
  equal(
    withLead(
      'Brown: Palace keen for Pino to cut out the bookings',
      'Former Manchester United chief scout Mick Brown says Yeremy Pino has let Crystal Palace down with his disciplinary record.',
    ),
    'news',
  );
});

Deno.test('past the opening paragraph, a rumor needs a second sign', () => {
  const aside =
    'Merit Kömür, who is still linked with a January exit, came on for the last ten minutes.';
  equal(withLead('Late goals against Köln extend Augsburg’s winning run', MATCH, aside), 'news');
  equal(withLead('Augsburg linked with Köln winger', MATCH, aside), 'rumor');
  equal(withLead('Augsburg reacts to links with Köln winger', MATCH, aside), 'news');
});
