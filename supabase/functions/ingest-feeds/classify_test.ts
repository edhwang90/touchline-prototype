import { equal } from 'node:assert/strict';
import { classify, type StoryType } from './classify.ts';

const typeOf = (title: string, summary = ''): StoryType =>
  classify({ title, summary, url: 'https://example.com/story', publishedAt: null });

Deno.test('hedged or intent words make a rumour, and win over transfer words', () => {
  equal(typeOf('Chelsea want to sign a new striker'), 'rumour');
  equal(typeOf('Arsenal linked with Serie A winger'), 'rumour');
  equal(typeOf('Liverpool in talks over January move'), 'rumour');
  equal(typeOf('Spurs close to signing a defender'), 'rumour');
  equal(typeOf('Four first-team players set to leave in the summer'), 'rumour');
  equal(typeOf('Newcastle tipped to re-sign former striker'), 'rumour');
  equal(typeOf('Barcelona could move for the playmaker'), 'rumour');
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

Deno.test('the summary can make a rumour, but not a transfer', () => {
  equal(
    typeOf('A big week for the winger', 'Several clubs are monitoring his situation.'),
    'rumour',
  );
  equal(typeOf('A big week for the winger', 'He joined the club from Porto in 2025.'), 'news');
});
