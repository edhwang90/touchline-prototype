import { deepStrictEqual, equal, rejects } from 'node:assert/strict';
import { type Fetch, SearchError, searchChannels } from './youtube.ts';

// Trimmed from a real search for "liverpool" (search.list, then channels.list).
const SOCCER = 'https://en.wikipedia.org/wiki/Association_football';
const SPORT = 'https://en.wikipedia.org/wiki/Sport';
const wiki = (topic: string) => `https://en.wikipedia.org/wiki/${topic}`;

const channel = (
  id: string,
  title: string,
  subscribers: string,
  topics: string[] | null,
  snippet: Record<string, string> = {},
) => ({
  id,
  snippet: { title, description: '', ...snippet },
  statistics: { subscriberCount: subscribers, hiddenSubscriberCount: false },
  ...(topics && { topicDetails: { topicCategories: topics } }),
});

const SEARCH_ORDER = [
  'UC9LQwHZoucFT94I2h6JOcjw', // Liverpool FC
  'UCzJnurLaWxWt1BzE_lPybWw', // Liverpool 2020: no topics, 0 subscribers
  'UCYMH86_aaHgIhHxUGrYYZBg', // David Lynch - Liverpool FC
  'UCM-cJjqremV5Q6GzYa-3sLQ', // The Golden Sky: 687 subscribers
  'UCLnlWPc-1jlTRcC-ORqhQSQ', // LIPA Liverpool: a performing-arts school
  'UC89cGt53oBNlnNIN0nnc-Jg', // Liverpool Football Team - Topic
  'UC30avO2n6knAFiH2c8e4qiw', // The Redmen TV
  'UCTfX12FOWRBB9nQfPuoCOuA', // The Guide Liverpool: a tourism guide
];

const SEARCH = {
  items: SEARCH_ORDER.map((channelId) => ({ id: { kind: 'youtube#channel', channelId } })),
};

// channels.list answers in its own order, not the search's.
const CHANNELS = {
  items: [
    channel('UCTfX12FOWRBB9nQfPuoCOuA', 'The Guide Liverpool', '12000', [
      wiki('Lifestyle_(sociology)'),
      wiki('Tourism'),
    ]),
    {
      ...channel('UCYMH86_aaHgIhHxUGrYYZBg', 'David Lynch - Liverpool FC', '0', [SOCCER, SPORT], {
        customUrl: '@davidlynchlfc',
        description: '\n  The latest news from Liverpool Football Club.\n',
      }),
      statistics: { hiddenSubscriberCount: true },
    },
    channel('UCzJnurLaWxWt1BzE_lPybWw', 'Liverpool 2020', '0', null),
    channel('UC89cGt53oBNlnNIN0nnc-Jg', 'Liverpool Football Team - Topic', '371', [
      SOCCER,
      wiki('Music'),
    ]),
    channel('UCM-cJjqremV5Q6GzYa-3sLQ', 'The Golden Sky | Liverpool FC Fan Channel', '687', [
      SOCCER,
      SPORT,
    ]),
    channel('UC9LQwHZoucFT94I2h6JOcjw', 'Liverpool FC', '12700000', [SOCCER, SPORT], {
      customUrl: '@liverpoolfc',
      description: 'Want to get closer to the Reds than anyone else?',
    }),
    channel('UC30avO2n6knAFiH2c8e4qiw', 'The Redmen TV', '582000', [SOCCER, SPORT], {
      customUrl: '@theredmentv',
    }),
    channel('UCLnlWPc-1jlTRcC-ORqhQSQ', 'LIPA Liverpool', '1660', [
      wiki('Music'),
      wiki('Performing_arts'),
    ]),
  ],
};

const KEY = 'test-youtube-key';

/** A fetch that answers each API path from `answers` and records every URL it was asked for. */
const stub = (answers: Record<string, () => Response>) => {
  const urls: URL[] = [];
  const fetch: Fetch = (raw) => {
    const url = new URL(raw);
    urls.push(url);
    const answer = answers[url.pathname.split('/').at(-1) ?? ''];
    if (!answer) throw new Error(`unexpected call to ${url.pathname}`);
    return Promise.resolve(answer());
  };
  return { fetch, urls };
};

const ok = (body: unknown) => () => Response.json(body);
const feedOf = (id: string) => `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`;

Deno.test('keeps soccer channels with 1,000 or more subscribers, in search order', async () => {
  const { fetch, urls } = stub({ search: ok(SEARCH), channels: ok(CHANNELS) });
  deepStrictEqual(await searchChannels('liverpool', KEY, fetch), [
    {
      id: 'UC9LQwHZoucFT94I2h6JOcjw',
      title: 'Liverpool FC',
      description: 'Want to get closer to the Reds than anyone else?',
      handle: '@liverpoolfc',
      subscribers: 12_700_000,
      feed_url: feedOf('UC9LQwHZoucFT94I2h6JOcjw'),
    },
    {
      id: 'UCYMH86_aaHgIhHxUGrYYZBg',
      title: 'David Lynch - Liverpool FC',
      description: '\n  The latest news from Liverpool Football Club.\n',
      handle: '@davidlynchlfc',
      // Hidden, so unknown: the channel stays.
      subscribers: null,
      feed_url: feedOf('UCYMH86_aaHgIhHxUGrYYZBg'),
    },
    {
      id: 'UC30avO2n6knAFiH2c8e4qiw',
      title: 'The Redmen TV',
      description: '',
      handle: '@theredmentv',
      subscribers: 582_000,
      feed_url: feedOf('UC30avO2n6knAFiH2c8e4qiw'),
    },
  ]);

  const [search, channels] = urls;
  deepStrictEqual(Object.fromEntries(search!.searchParams), {
    part: 'snippet',
    type: 'channel',
    maxResults: '25',
    q: 'liverpool',
    key: KEY,
  });
  equal(channels!.searchParams.get('id'), SEARCH_ORDER.join(','));
  equal(channels!.searchParams.get('part'), 'snippet,statistics,topicDetails');
});

Deno.test('finds nothing without asking for channel details when the search is empty', async () => {
  const { fetch, urls } = stub({ search: ok({ items: [] }) });
  deepStrictEqual(await searchChannels('zzzz', KEY, fetch), []);
  equal(urls.length, 1);
});

Deno.test(
  'says when the daily quota is spent, and gives the status of any other refusal',
  async () => {
    const refusal = (status: number, reason: string) => () =>
      Response.json({ error: { code: status, errors: [{ reason }] } }, { status });
    const cases: [() => Response, number, string][] = [
      [
        refusal(403, 'quotaExceeded'),
        503,
        "YouTube search has reached today's limit. Try again tomorrow.",
      ],
      [
        refusal(403, 'dailyLimitExceeded'),
        503,
        "YouTube search has reached today's limit. Try again tomorrow.",
      ],
      [refusal(400, 'keyInvalid'), 502, 'YouTube search failed (HTTP 400).'],
      [() => new Response('<html>', { status: 500 }), 502, 'YouTube search failed (HTTP 500).'],
    ];
    for (const [answer, status, message] of cases) {
      const { fetch } = stub({ search: answer });
      await rejects(searchChannels('liverpool', KEY, fetch), (error) => {
        equal(error instanceof SearchError, true);
        equal((error as SearchError).status, status);
        equal((error as SearchError).message, message);
        return true;
      });
    }
  },
);
