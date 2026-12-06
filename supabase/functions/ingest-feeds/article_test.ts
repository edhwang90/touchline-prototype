import { deepStrictEqual } from 'node:assert/strict';
import { leadOf } from './article.ts';

const para = (text: string) => `<p>${text}</p>`;
const LONG_A =
  'Xavi Simons is set to make his long-awaited return to first-team training in just seven to ten days.';
const LONG_B =
  'Tottenham supporters have been handed a huge fitness boost ahead of the busy festive period, say reports.';

Deno.test('the lead starts where the page marks the article body', () => {
  const bio =
    'Alfredo is one of the most highly respected football journalists in Italy, breaking many of the biggest stories.';
  const html = `<aside>${para(bio)}</aside><div class="entry-content">${para(LONG_A)}${para(LONG_B)}</div>`;
  deepStrictEqual(leadOf(html), [LONG_A, LONG_B]);
});

Deno.test('without a marked body, it starts at the first article element', () => {
  const nav =
    'Explore our football coverage across the Premier League, La Liga, Serie A, the Bundesliga and more.';
  deepStrictEqual(leadOf(`<nav>${para(nav)}</nav><article>${para(LONG_A)}</article>`), [LONG_A]);
  deepStrictEqual(leadOf(`<main>${para(LONG_A)}</main>`), [LONG_A]);
});

Deno.test('short paragraphs and boilerplate are skipped, and at most four are kept', () => {
  const signup =
    'Join The Club for quick access. Enter your email below and we will send you our newsletter every morning.';
  const html = `<div id="article-body">${para('By Charles Watts')}${para(signup)}${[1, 2, 3, 4, 5]
    .map((n) => para(`${n}. ${LONG_A}`))
    .join('')}</div>`;
  deepStrictEqual(
    leadOf(html),
    [1, 2, 3, 4].map((n) => `${n}. ${LONG_A}`),
  );
});

Deno.test('the lead is plain text, with entities decoded', () => {
  const html = `<article><p class="lede">I&#8217;m told <a href="/x">Liverpool</a> are &quot;keen&quot; on a move for the Real Madrid defender &amp; captain in January.</p></article>`;
  deepStrictEqual(leadOf(html), [
    'I’m told Liverpool are "keen" on a move for the Real Madrid defender & captain in January.',
  ]);
  deepStrictEqual(leadOf('<html><body>No paragraphs here.</body></html>'), []);
});
