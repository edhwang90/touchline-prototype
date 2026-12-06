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

Deno.test(
  'short paragraphs and boilerplate are skipped, and the first four and last three kept',
  () => {
    const signup =
      'Join The Club for quick access. Enter your email below and we will send you our newsletter every morning.';
    const readNext =
      'READ NEXT: The Premier League legend you will not believe went 007 after record-breaking transfer';
    const html = `<div id="article-body">${para('By Charles Watts')}${para(signup)}${[
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]
      .map((n) => para(`${n}. ${LONG_A}`))
      .join('')}${para(readNext)}</div>`;
    deepStrictEqual(
      leadOf(html),
      [1, 2, 3, 4, 7, 8, 9].map((n) => `${n}. ${LONG_A}`),
    );
  },
);

Deno.test('the last paragraphs are the body’s, not the comments or stories after it', () => {
  const body = [1, 2, 3, 4, 5, 6].map((n) => `<div class="block">${para(`${n}. ${LONG_A}`)}</div>`);
  const after = `<section class="comments">${para(LONG_B)}</section>`;
  const page = `<article><div class="entry-content">${body.join('')}</div>${para(LONG_B)}</article>`;
  deepStrictEqual(
    leadOf(page + after),
    [1, 2, 3, 4, 5, 6].map((n) => `${n}. ${LONG_A}`),
  );
  // A short body has no tail, and its paragraphs aren't repeated.
  deepStrictEqual(leadOf(`<article>${para(LONG_A)}${para(LONG_B)}</article>`), [LONG_A, LONG_B]);
});

Deno.test('a page cut off before its body closes gives its opening paragraphs only', () => {
  const html = `<article>${[1, 2, 3, 4, 5, 6].map((n) => para(`${n}. ${LONG_A}`)).join('')}`;
  deepStrictEqual(
    leadOf(html),
    [1, 2, 3, 4].map((n) => `${n}. ${LONG_A}`),
  );
  deepStrictEqual(
    leadOf(`<main>${[1, 2, 3, 4, 5].map((n) => para(`${n}. ${LONG_A}`)).join('')}</main>`),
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
