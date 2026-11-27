import { deepStrictEqual, equal } from 'node:assert/strict';
import type { FeedItem } from './feed.ts';
import { toStoryRows } from './pipeline.ts';
import { createTagger } from './tagger.ts';

const NOW = new Date('2026-11-27T12:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const SOURCE = { id: 'source-1', name: 'Fixture News', url: 'https://example.com/rss' };
const tag = createTagger([
  { name: 'Arsenal', kind: 'club', detail: 'Premier League' },
  { name: 'Champions League', kind: 'league', detail: 'Europe' },
]);

const item = (overrides: Partial<FeedItem>): FeedItem => ({
  title: 'Arsenal win the derby',
  url: 'https://example.com/arsenal-win',
  publishedAt: '2026-11-26T20:00:00Z',
  summary: '',
  ...overrides,
});

const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY_MS).toISOString();

Deno.test('a tagged item becomes a stories row', () => {
  const { rows } = toStoryRows(
    [item({ title: 'Arsenal linked with a Champions League winger' })],
    SOURCE,
    tag,
    NOW,
  );
  deepStrictEqual(rows, [
    {
      published_at: '2026-11-26T20:00:00.000Z',
      type: 'rumour',
      headline: 'Arsenal linked with a Champions League winger',
      url: 'https://example.com/arsenal-win',
      club: 'Arsenal',
      competition: 'Champions League',
      source_id: 'source-1',
    },
  ]);
});

Deno.test('items are skipped for no link, no title, age over 30 days, and no club', () => {
  const { rows, skipped } = toStoryRows(
    [
      item({}),
      item({ url: null }),
      item({ title: '' }),
      item({ publishedAt: daysAgo(31) }),
      item({ title: 'A quiet night in the Champions League' }),
    ],
    SOURCE,
    tag,
    NOW,
  );
  equal(rows.length, 1);
  deepStrictEqual(skipped, { no_link: 1, no_title: 1, too_old: 1, untagged: 1 });
});

Deno.test('the cutoff is 30 days before now', () => {
  const { rows, skipped } = toStoryRows(
    [item({ publishedAt: daysAgo(29.9) }), item({ publishedAt: daysAgo(30.1) })],
    SOURCE,
    tag,
    NOW,
  );
  deepStrictEqual(
    rows.map((row) => row.published_at),
    [daysAgo(29.9)],
  );
  equal(skipped.too_old, 1);
});

Deno.test('an item with no usable date is published now', () => {
  const { rows } = toStoryRows(
    [
      item({ publishedAt: null }),
      item({ publishedAt: 'sometime last week' }),
      item({ publishedAt: '2027-01-01T00:00:00Z' }),
    ],
    SOURCE,
    tag,
    NOW,
  );
  deepStrictEqual(
    rows.map((row) => row.published_at),
    [NOW.toISOString(), NOW.toISOString(), NOW.toISOString()],
  );
});

Deno.test('an RSS date with a time zone parses to UTC', () => {
  const { rows } = toStoryRows(
    [item({ publishedAt: 'Thu, 26 Nov 2026 13:00:31 +0100' })],
    SOURCE,
    tag,
    NOW,
  );
  equal(rows[0]?.published_at, '2026-11-26T12:00:31.000Z');
});
