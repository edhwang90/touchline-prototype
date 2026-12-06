import { deepStrictEqual, equal } from 'node:assert/strict';
import { parseFeed } from '../ingest-feeds/feed.ts';
import {
  checkHost,
  checkUrl,
  describeFailure,
  type Failure,
  FeedError,
  fetchFeedText,
  fetchPageText,
  isBlockedAddress,
  keepWholeItems,
  type ReadDeps,
  type Resolve,
  toFailure,
} from './guard.ts';

const PUBLIC_IP = '93.184.215.14';
const publicDns: Resolve = () => Promise.resolve([PUBLIC_IP]);
const noDns: Resolve = () => Promise.reject(new Error('resolve should not be called'));
const signal = () => AbortSignal.timeout(1_000);

const failureOf = async (run: () => unknown): Promise<Failure> => {
  try {
    await run();
  } catch (error) {
    return toFailure(error);
  }
  throw new Error('expected the read to fail');
};

const deps = (fetch: ReadDeps['fetch'], overrides: Partial<ReadDeps> = {}): ReadDeps => ({
  fetch,
  resolve: publicDns,
  timeoutMs: 1_000,
  maxBytes: 1_000,
  ...overrides,
});

const redirect = (location: string) => new Response(null, { status: 301, headers: { location } });

Deno.test('refuses IPv4 addresses that are not on the public internet', () => {
  const blocked = [
    '0.0.0.0',
    '10.1.2.3',
    '100.64.0.1',
    '127.0.0.1',
    '127.255.255.254',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.0.0.8',
    '192.0.2.1',
    '192.168.1.1',
    '198.18.0.1',
    '198.51.100.7',
    '203.0.113.9',
    '224.0.0.1',
    '239.255.255.250',
    '240.0.0.1',
    '255.255.255.255',
  ];
  for (const ip of blocked) equal(isBlockedAddress(ip), true, ip);
  for (const ip of ['8.8.8.8', '151.101.1.69', '172.32.0.1', '100.128.0.1', PUBLIC_IP]) {
    equal(isBlockedAddress(ip), false, ip);
  }
});

Deno.test('refuses IPv6 addresses that are not global unicast, or that embed IPv4', () => {
  const blocked = [
    '::',
    '::1',
    'fe80::1',
    'fe80::1%eth0',
    'fc00::1',
    'fd12:3456::1',
    'ff02::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::127.0.0.1',
    '64:ff9b::7f00:1',
    '2001::1',
    '2001:db8::1',
    '2002:7f00:1::1',
    '3fff::1',
    'not an address',
    '1:2:3:4:5:6:7:8:9',
  ];
  for (const ip of blocked) equal(isBlockedAddress(ip), true, ip);
  for (const ip of ['2a00:1450:4009:81f::200e', '2606:4700::6810:84e5', '2001:4860:4860::8888']) {
    equal(isBlockedAddress(ip), false, ip);
  }
});

Deno.test('allows http(s) on ports 80 and 443 only, with no credentials', async () => {
  for (const ok of [
    'https://example.com/rss',
    'http://example.com:80/',
    'https://example.com:443/x',
  ]) {
    equal(checkUrl(ok).hostname, 'example.com');
  }
  const refused: [string, Failure['code']][] = [
    ['not a url', 'invalid_url'],
    ['ftp://example.com/feed', 'invalid_url'],
    ['file:///etc/passwd', 'invalid_url'],
    [`https://example.com/${'a'.repeat(2048)}`, 'invalid_url'],
    ['https://user:pass@example.com/rss', 'not_allowed'],
    ['https://user@example.com/rss', 'not_allowed'],
    ['http://example.com:8080/rss', 'not_allowed'],
    ['http://localhost:54321/', 'not_allowed'],
  ];
  for (const [url, code] of refused) equal((await failureOf(() => checkUrl(url))).code, code, url);
});

Deno.test('refuses IP-literal hosts in private ranges without a DNS lookup', async () => {
  for (const url of [
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://[::ffff:10.0.0.1]/',
    'http://2130706433/', // 127.0.0.1 as one number
    'http://0x7f.1/', // 127.0.0.1 in hex shorthand
  ]) {
    const { hostname } = checkUrl(url);
    deepStrictEqual(await failureOf(() => checkHost(hostname, noDns, signal())), {
      code: 'not_allowed',
    });
  }
  await checkHost(PUBLIC_IP, noDns, signal());
});

Deno.test('refuses a host when any of its addresses is private, or it has none', async () => {
  const resolvesTo =
    (addresses: string[]): Resolve =>
    () =>
      Promise.resolve(addresses);
  await checkHost('feeds.example.com', resolvesTo([PUBLIC_IP, '2606:4700::1']), signal());
  deepStrictEqual(
    await failureOf(() => checkHost('a.example', resolvesTo([PUBLIC_IP, '10.0.0.5']), signal())),
    { code: 'not_allowed' },
  );
  deepStrictEqual(await failureOf(() => checkHost('b.example', resolvesTo(['::1']), signal())), {
    code: 'not_allowed',
  });
  deepStrictEqual(await failureOf(() => checkHost('c.example', resolvesTo([]), signal())), {
    code: 'unresolved',
  });
});

Deno.test('follows a redirect to a public host and returns the body', async () => {
  const seen: string[] = [];
  const text = await fetchFeedText(
    'http://example.com/rss',
    deps((url) => {
      seen.push(url);
      return Promise.resolve(
        url === 'http://example.com/rss'
          ? redirect('https://example.com/feed.xml')
          : new Response('<rss/>'),
      );
    }),
  );
  equal(text, '<rss/>');
  deepStrictEqual(seen, ['http://example.com/rss', 'https://example.com/feed.xml']);
});

Deno.test('checks every redirect hop the way it checks the first URL', async () => {
  const seen: string[] = [];
  const fetch: ReadDeps['fetch'] = (url) => {
    seen.push(url);
    return Promise.resolve(redirect('http://169.254.169.254/latest/meta-data/'));
  };
  deepStrictEqual(await failureOf(() => fetchFeedText('https://example.com/rss', deps(fetch))), {
    code: 'not_allowed',
  });
  deepStrictEqual(seen, ['https://example.com/rss']);

  // A public name that resolves to a private address is refused on the hop too.
  const resolve: Resolve = (host) =>
    Promise.resolve(host === 'internal.example' ? ['10.0.0.1'] : [PUBLIC_IP]);
  const toInternal: ReadDeps['fetch'] = () =>
    Promise.resolve(redirect('https://internal.example/'));
  deepStrictEqual(
    await failureOf(() => fetchFeedText('https://example.com/rss', deps(toInternal, { resolve }))),
    { code: 'not_allowed' },
  );
  deepStrictEqual(
    await failureOf(() =>
      fetchFeedText(
        'https://example.com/rss',
        deps(() => Promise.resolve(redirect('http://example.com:8080/'))),
      ),
    ),
    { code: 'not_allowed' },
  );
});

Deno.test('follows at most three redirects', async () => {
  let hops = 0;
  const loop: ReadDeps['fetch'] = () => {
    hops++;
    return Promise.resolve(redirect(`/hop-${hops}`));
  };
  deepStrictEqual(await failureOf(() => fetchFeedText('https://example.com/rss', deps(loop))), {
    code: 'redirects',
  });
  equal(hops, 4);
});

Deno.test('reports the status of a feed that answers with an error', async () => {
  const notFound: ReadDeps['fetch'] = () => Promise.resolve(new Response('gone', { status: 404 }));
  deepStrictEqual(await failureOf(() => fetchFeedText('https://example.com/rss', deps(notFound))), {
    code: 'http_status',
    status: 404,
  });
});

const RSS_HEAD = '<?xml version="1.0"?><rss version="2.0"><channel><title>Pod</title>';
const rssItem = (n: number) =>
  `<item><title>Episode ${n}</title><link>https://example.com/${n}</link></item>`;
const ATOM_HEAD =
  '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Pod</title>';
const atomEntry = (n: number) =>
  `<entry><title>Episode ${n}</title><link href="https://example.com/${n}"/></entry>`;

const titles = (xml: string) => parseFeed(xml).items.map((item) => item.title);

Deno.test('keeps the whole items of a feed cut off past the size cap', async () => {
  const forty = Array.from({ length: 40 }, (_, i) => i + 1);
  // 1,000 bytes hold the head and 13 whole RSS items (998 bytes), or 12 Atom entries (987).
  const feeds: [string, number][] = [
    [`${RSS_HEAD}${forty.map(rssItem).join('')}</channel></rss>`, 13],
    [`${ATOM_HEAD}${forty.map(atomEntry).join('')}</feed>`, 12],
  ];
  for (const [feed, whole] of feeds) {
    const text = await fetchFeedText(
      'https://example.com/rss',
      deps(() => Promise.resolve(new Response(feed))),
    );
    deepStrictEqual(
      titles(text),
      forty.slice(0, whole).map((n) => `Episode ${n}`),
    );
  }

  // An endless body stops at the cap too.
  let pulls = 0;
  const endless = new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(new TextEncoder().encode(RSS_HEAD)),
    pull: (controller) => {
      pulls++;
      controller.enqueue(new TextEncoder().encode(rssItem(pulls)));
    },
  });
  const streamed = await fetchFeedText(
    'https://example.com/rss',
    deps(() => Promise.resolve(new Response(endless))),
  );
  equal(titles(streamed).length, 13);
  equal(pulls < 20, true, `read ${pulls} chunks of an endless body`);
});

Deno.test('refuses a feed whose first whole item is past the size cap', async () => {
  const noItem = `${RSS_HEAD}<item><title>${'x'.repeat(2_000)}</title></item></channel></rss>`;
  deepStrictEqual(
    await failureOf(() =>
      fetchFeedText(
        'https://example.com/rss',
        deps(() => Promise.resolve(new Response(noItem))),
      ),
    ),
    { code: 'too_large' },
  );
});

Deno.test('calls a long page that isn’t a feed "not a feed", not "too large"', async () => {
  // A YouTube channel page is megabytes of HTML with no RSS in it.
  const page = `<!doctype html><html><head><title>The Redmen TV</title></head><body>${'x'.repeat(5_000)}</body></html>`;
  const binary = new Uint8Array(5_000);
  for (const body of [page, binary]) {
    deepStrictEqual(
      await failureOf(() =>
        fetchFeedText(
          'https://www.youtube.com/TheRedmenTV',
          deps(() => Promise.resolve(new Response(body))),
        ),
      ),
      { code: 'not_a_feed' },
    );
  }
});

Deno.test(
  'a page past the size cap keeps its first bytes, with the same address checks',
  async () => {
    const page = `<html><body><p>${'x'.repeat(5_000)}</p></body></html>`;
    const text = await fetchPageText(
      'https://example.com/article',
      deps(() => Promise.resolve(new Response(page))),
    );
    equal(text, page.slice(0, 1_000));
    deepStrictEqual(
      await failureOf(() =>
        fetchPageText(
          'https://example.com/article',
          deps(() => Promise.resolve(redirect('http://169.254.169.254/latest/meta-data/'))),
        ),
      ),
      { code: 'not_allowed' },
    );
  },
);

Deno.test('returns a feed within the size cap unchanged', async () => {
  const fits = 'x'.repeat(1_000);
  equal(
    await fetchFeedText(
      'https://example.com/rss',
      deps(() => Promise.resolve(new Response(fits))),
    ),
    fits,
  );
  // A content-length past the cap no longer matters: only what arrives counts.
  const declared: ReadDeps['fetch'] = () =>
    Promise.resolve(new Response('small', { headers: { 'content-length': '5000' } }));
  equal(await fetchFeedText('https://example.com/rss', deps(declared)), 'small');
});

Deno.test('closes a cut-off RSS or Atom body after its last whole item', () => {
  equal(
    keepWholeItems(`${RSS_HEAD}${rssItem(1)}${rssItem(2)}<item><title>Epi`),
    `${RSS_HEAD}${rssItem(1)}${rssItem(2)}</channel></rss>`,
  );
  // An Atom entry that quotes "</item>" is still cut as Atom.
  const quoting = '<entry><title>A</title><content><![CDATA[</item>]]></content></entry>';
  equal(keepWholeItems(`${ATOM_HEAD}${quoting}<entry><title>B`), `${ATOM_HEAD}${quoting}</feed>`);
  equal(keepWholeItems(`${RSS_HEAD}<item><title>Epi`), null);
  equal(keepWholeItems('<html><body>'), null);
});

Deno.test('gives up on a feed that takes too long', async () => {
  const hangs: ReadDeps['fetch'] = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    });
  deepStrictEqual(
    await failureOf(() => fetchFeedText('https://example.com/rss', deps(hangs, { timeoutMs: 20 }))),
    { code: 'timeout' },
  );

  const slowBody: ReadDeps['fetch'] = (_url, init) =>
    Promise.resolve(
      new Response(
        new ReadableStream({
          start: (controller) => {
            controller.enqueue(new TextEncoder().encode('<rss>'));
            init.signal?.addEventListener('abort', () => controller.error(init.signal?.reason));
          },
        }),
      ),
    );
  deepStrictEqual(
    await failureOf(() =>
      fetchFeedText('https://example.com/rss', deps(slowBody, { timeoutMs: 20 })),
    ),
    { code: 'timeout' },
  );
});

Deno.test('maps each failure to a status code and a short message', () => {
  const cases: [Failure, number, string][] = [
    [{ code: 'bad_request' }, 400, 'Send the feed URL as { "url": "…" }.'],
    [{ code: 'invalid_url' }, 400, 'Enter a feed URL that starts with http:// or https://.'],
    [{ code: 'not_allowed' }, 403, "That address isn't allowed."],
    [{ code: 'unresolved' }, 422, "Couldn't find that site."],
    [{ code: 'unreachable' }, 502, "Couldn't reach the feed."],
    [{ code: 'redirects' }, 502, 'The feed redirected too many times.'],
    [{ code: 'http_status', status: 404 }, 502, 'The feed answered HTTP 404.'],
    [{ code: 'timeout' }, 504, 'The feed took too long to answer.'],
    [{ code: 'too_large' }, 502, 'The feed is too large.'],
    [{ code: 'not_a_feed' }, 422, "That isn't an RSS or Atom feed."],
  ];
  for (const [failure, status, message] of cases) {
    deepStrictEqual(describeFailure(failure), { status, message });
  }

  deepStrictEqual(toFailure(new FeedError({ code: 'too_large' })), { code: 'too_large' });
  deepStrictEqual(toFailure(new DOMException('slow', 'TimeoutError')), { code: 'timeout' });
  deepStrictEqual(toFailure(new TypeError('error sending request')), { code: 'unreachable' });
});
