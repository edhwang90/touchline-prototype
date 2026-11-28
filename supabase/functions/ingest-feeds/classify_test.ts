import { equal } from 'node:assert/strict';
import { classify, type StoryType } from './classify.ts';

const typeOf = (title: string, summary = ''): StoryType =>
  classify({ title, summary, url: 'https://example.com/story', publishedAt: null });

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
