// Parses an RSS 2.0 or Atom feed into plain-text items. Pure: no fetching here.
import { XMLParser } from 'fast-xml-parser';

/** One RSS item or Atom entry, as plain text. */
export interface FeedItem {
  /** Decoded and stripped of HTML. Empty when the item has none. */
  title: string;
  /** The item's http(s) link, or null when it has none or it isn't http(s). */
  url: string | null;
  /** The date as the feed wrote it, or null. The pipeline parses it. */
  publishedAt: string | null;
  /** The description or summary, decoded and stripped of HTML. */
  summary: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  // decode() handles every entity, including the ones feeds put inside CDATA.
  processEntities: false,
  parseTagValue: false,
  isArray: (name) => name === 'item' || name === 'entry' || name === 'link',
});

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  pound: '£',
  euro: '€',
};

// shortcut: named entities outside NAMED_ENTITIES stay encoded; add them if a feed uses them.
const decode = (s: string): string =>
  s.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (entity, body: string) => {
    if (!body.startsWith('#')) return NAMED_ENTITIES[body] ?? entity;
    const hex = body[1] === 'x' || body[1] === 'X';
    const code = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });

/**
 * HTML or escaped HTML as plain text: tags and comments become spaces, entities are decoded, and
 * whitespace runs collapse. Decodes first so escaped HTML becomes tags, then again for entities
 * that were double-escaped.
 */
export const toText = (raw: string): string =>
  decode(decode(raw).replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// A parsed element is a string, or an object with '#text' when it has attributes.
const textOf = (node: unknown): string => {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return textOf(node[0]);
  if (isRecord(node)) return textOf(node['#text']);
  return '';
};

const httpUrl = (raw: string): string | null => {
  try {
    const url = new URL(decode(raw).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
};

// RSS: <link>url</link>. Atom: <link href="url"/>, where the story is the alternate link.
const linkOf = (links: unknown): string | null => {
  for (const link of Array.isArray(links) ? links : []) {
    if (typeof link === 'string') return httpUrl(link);
    if (!isRecord(link)) continue;
    const href = link['@_href'];
    const rel = link['@_rel'] ?? 'alternate';
    if (typeof href === 'string' && rel === 'alternate') return httpUrl(href);
    if (typeof link['#text'] === 'string') return httpUrl(link['#text']);
  }
  return null;
};

const firstText = (...nodes: unknown[]): string | null => {
  for (const node of nodes) {
    const value = textOf(node).trim();
    if (value) return value;
  }
  return null;
};

// Aggregators such as Google News end each title with " - <publisher>" and name it in <source>.
const withoutPublisher = (title: string, publisher: string): string =>
  publisher && title.endsWith(` - ${publisher}`)
    ? title.slice(0, -(publisher.length + 3)).trim()
    : title;

const toItem = (node: unknown, summaryKey: 'description' | 'summary'): FeedItem => {
  const item = isRecord(node) ? node : {};
  return {
    title: withoutPublisher(toText(textOf(item.title)), toText(textOf(item.source))),
    url: linkOf(item.link),
    publishedAt: firstText(item.pubDate, item['dc:date'], item.published, item.updated),
    summary: toText(textOf(item[summaryKey])),
  };
};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** A parsed feed: its title and its items. */
export interface Feed {
  /** The RSS channel's or Atom feed's title as plain text, or null when it has none. */
  title: string | null;
  /** In feed order. */
  items: FeedItem[];
}

/**
 * Parses an RSS 2.0 or Atom feed into its title and items.
 * Throws when the XML is neither, so the caller can record the feed as failed.
 */
export const parseFeed = (xml: string): Feed => {
  const doc: unknown = parser.parse(xml);
  if (!isRecord(doc)) throw new Error('Not an RSS or Atom feed');
  if (isRecord(doc.rss) && isRecord(doc.rss.channel)) {
    const channel = doc.rss.channel;
    return {
      title: toText(textOf(channel.title)) || null,
      items: asArray(channel.item).map((item) => toItem(item, 'description')),
    };
  }
  if (isRecord(doc.feed)) {
    return {
      title: toText(textOf(doc.feed.title)) || null,
      items: asArray(doc.feed.entry).map((entry) => toItem(entry, 'summary')),
    };
  }
  throw new Error('Not an RSS or Atom feed');
};
