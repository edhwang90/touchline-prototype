import { deepStrictEqual, equal, throws } from 'node:assert/strict';
import { parseFeed } from './feed.ts';

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Fixture FC News</title>
    <link>https://example.com/</link>
    <item>
      <title><![CDATA[ Saka&#039;s late goal lifts Arsenal &amp; Rice ]]></title>
      <link>
        https://example.com/news/saka?ref=rss&amp;page=1
      </link>
      <pubDate>Fri, 27 Nov 2026 18:30:00 GMT</pubDate>
      <description><![CDATA[<p>Bukayo Saka&#8217;s <a href="https://example.com/x">winner</a>
        settled it.</p><!-- tracking -->]]></description>
    </item>
    <item>
      <title>A story with no link</title>
      <description>Plain &amp; simple</description>
    </item>
    <item>
      <title>A story with a script link</title>
      <link>javascript:alert(1)</link>
    </item>
  </channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Fixture Atom</title>
  <entry>
    <title type="html">Derby ends level at San Siro</title>
    <link rel="self" href="https://example.com/feed/derby"/>
    <link rel="alternate" href="https://example.com/derby"/>
    <updated>2026-11-26T22:00:00Z</updated>
    <summary type="html">&lt;b&gt;Inter&lt;/b&gt; and Milan share the points</summary>
  </entry>
  <entry>
    <title>Second entry</title>
    <link href="https://example.com/second"/>
    <published>2026-11-25T10:00:00Z</published>
    <updated>2026-11-26T10:00:00Z</updated>
  </entry>
</feed>`;

Deno.test('parseFeed reads RSS items as plain text', () => {
  deepStrictEqual(parseFeed(RSS).items, [
    {
      title: "Saka's late goal lifts Arsenal & Rice",
      url: 'https://example.com/news/saka?ref=rss&page=1',
      publishedAt: 'Fri, 27 Nov 2026 18:30:00 GMT',
      summary: 'Bukayo Saka’s winner settled it.',
    },
    { title: 'A story with no link', url: null, publishedAt: null, summary: 'Plain & simple' },
    { title: 'A story with a script link', url: null, publishedAt: null, summary: '' },
  ]);
});

Deno.test(
  'parseFeed reads Atom entries, preferring the alternate link and the published date',
  () => {
    deepStrictEqual(parseFeed(ATOM).items, [
      {
        title: 'Derby ends level at San Siro',
        url: 'https://example.com/derby',
        publishedAt: '2026-11-26T22:00:00Z',
        summary: 'Inter and Milan share the points',
      },
      {
        title: 'Second entry',
        url: 'https://example.com/second',
        publishedAt: '2026-11-25T10:00:00Z',
        summary: '',
      },
    ]);
  },
);

Deno.test('parseFeed returns the title as plain text, or null when the feed has none', () => {
  equal(parseFeed(RSS).title, 'Fixture FC News');
  equal(parseFeed(ATOM).title, 'Fixture Atom');
  equal(
    parseFeed('<rss><channel><title><![CDATA[ Kop &amp; Co ]]></title></channel></rss>').title,
    'Kop & Co',
  );
  equal(parseFeed('<feed><entry><title>An entry</title></entry></feed>').title, null);
});

Deno.test('parseFeed throws on XML that is not a feed', () => {
  throws(() => parseFeed('<html><body>Not found</body></html>'));
});

Deno.test('parseFeed drops the " - publisher" an aggregator adds to a title', () => {
  const titles = parseFeed(`<rss version="2.0"><channel><title>News</title>
    <item><title>Arsenal win again - ESPN</title><link>https://example.com/a</link>
      <source url="https://www.espn.com">ESPN</source></item>
    <item><title>Inter - Milan: the derby report</title><link>https://example.com/b</link>
      <source url="https://example.com">The Athletic</source></item>
    <item><title>Chelsea - Forest</title><link>https://example.com/c</link></item>
  </channel></rss>`).items.map((item) => item.title);
  deepStrictEqual(titles, [
    'Arsenal win again',
    'Inter - Milan: the derby report',
    'Chelsea - Forest',
  ]);
});
