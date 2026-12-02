import assert from 'node:assert/strict';

// verify_jwt is off, so this key check is what stops calls from outside the app.
Deno.env.set('SUPABASE_URL', 'http://localhost:54321');
Deno.env.set('SUPABASE_SECRET_KEYS', JSON.stringify({ default: 'sb_secret_test' }));
Deno.env.set('SUPABASE_PUBLISHABLE_KEYS', JSON.stringify({ default: 'sb_publishable_test' }));
const KEY = 'AIza-test-youtube-key';
Deno.env.set('YOUTUBE_API_KEY', KEY);
const { default: handler } = await import('./index.ts');

const APP = { apikey: 'sb_publishable_test' };

const call = async (body?: unknown, method = 'POST', headers: Record<string, string> = APP) => {
  const res = await handler.fetch(
    new Request('http://localhost/functions/v1/search-youtube', {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await res.text();
  // No answer may ever carry the YouTube key.
  assert.equal(text.includes(KEY), false, `the key leaked in ${text}`);
  return { status: res.status, body: text ? JSON.parse(text) : null };
};

/** Swaps the global fetch YouTube is called with for `answer` while `run` runs. */
const withYouTube = async (answer: (url: URL) => Response, run: () => Promise<void>) => {
  const real = globalThis.fetch;
  const calls: URL[] = [];
  globalThis.fetch = (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    calls.push(url);
    return Promise.resolve(answer(url));
  };
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return calls;
};

const SOCCER = 'https://en.wikipedia.org/wiki/Association_football';
const youtube = (url: URL) =>
  url.pathname.endsWith('/search')
    ? Response.json({ items: [{ id: { channelId: 'UC30avO2n6knAFiH2c8e4qiw' } }] })
    : Response.json({
        items: [
          {
            id: 'UC30avO2n6knAFiH2c8e4qiw',
            snippet: { title: 'The Redmen TV', description: '', customUrl: '@theredmentv' },
            statistics: { subscriberCount: '582000', hiddenSubscriberCount: false },
            topicDetails: { topicCategories: [SOCCER] },
          },
        ],
      });

Deno.test('refuses a call without the publishable key, and anything but POST', async () => {
  assert.equal((await call({ query: 'kop' }, 'POST', {})).status, 401);
  assert.equal((await call({ query: 'kop' }, 'POST', { apikey: 'sb_secret_test' })).status, 401);
  assert.equal((await call(undefined, 'GET')).status, 405);
});

Deno.test('refuses a search that is missing, empty or longer than 100 characters', async () => {
  for (const body of [
    undefined,
    { q: 'kop' },
    { query: 42 },
    { query: '   ' },
    { query: 'k'.repeat(101) },
  ]) {
    assert.deepEqual(await call(body), {
      status: 400,
      body: { error: 'Send a search of 1 to 100 characters as { "query": "…" }.' },
    });
  }
});

Deno.test('says YouTube search is not set up while the key is missing', async () => {
  Deno.env.delete('YOUTUBE_API_KEY');
  try {
    assert.deepEqual(await call({ query: 'kop' }), {
      status: 503,
      body: { error: "YouTube search isn't set up yet." },
    });
  } finally {
    Deno.env.set('YOUTUBE_API_KEY', KEY);
  }
});

Deno.test(
  'answers with the soccer channels found, and from memory for the same search',
  async () => {
    const calls = await withYouTube(youtube, async () => {
      const first = await call({ query: ' Redmen ' });
      assert.deepEqual(first, {
        status: 200,
        body: {
          channels: [
            {
              id: 'UC30avO2n6knAFiH2c8e4qiw',
              title: 'The Redmen TV',
              description: '',
              handle: '@theredmentv',
              subscribers: 582000,
              feed_url:
                'https://www.youtube.com/feeds/videos.xml?channel_id=UC30avO2n6knAFiH2c8e4qiw',
            },
          ],
        },
      });
      assert.deepEqual(await call({ query: 'REDMEN' }), first);
    });
    // search.list and channels.list once: the second search came from memory.
    assert.equal(calls.length, 2);
    assert.equal(calls[0]?.searchParams.get('q'), 'Redmen');
  },
);

Deno.test(
  'passes on the quota message, and never the key when YouTube or the network fails',
  async () => {
    const quota = () =>
      Response.json(
        { error: { code: 403, errors: [{ reason: 'quotaExceeded' }] } },
        { status: 403 },
      );
    await withYouTube(quota, async () => {
      assert.deepEqual(await call({ query: 'quota' }), {
        status: 503,
        body: { error: "YouTube search has reached today's limit. Try again tomorrow." },
      });
    });

    // Deno's fetch errors quote the request URL, key included.
    const logged: unknown[][] = [];
    const realError = console.error;
    console.error = (...args: unknown[]) => logged.push(args);
    try {
      await withYouTube(
        (url) => {
          throw new TypeError(`error sending request for url (${url.href})`);
        },
        async () => {
          assert.deepEqual(await call({ query: 'offline' }), {
            status: 502,
            body: { error: "Couldn't reach YouTube. Try again." },
          });
        },
      );
    } finally {
      console.error = realError;
    }
    assert.equal(JSON.stringify(logged).includes(KEY), false);
  },
);
