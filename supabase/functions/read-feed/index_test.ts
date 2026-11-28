import assert from 'node:assert/strict';

// verify_jwt is off, so this key check is what stops calls from outside the app.
Deno.env.set('SUPABASE_URL', 'http://localhost:54321');
Deno.env.set('SUPABASE_SECRET_KEYS', JSON.stringify({ default: 'sb_secret_test' }));
Deno.env.set('SUPABASE_PUBLISHABLE_KEYS', JSON.stringify({ default: 'sb_publishable_test' }));
const { default: handler } = await import('./index.ts');

const call = async (headers: Record<string, string>, method = 'POST', body?: unknown) => {
  const res = await handler.fetch(
    new Request('http://localhost/functions/v1/read-feed', {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
};

const APP = { apikey: 'sb_publishable_test' };

Deno.test('refuses a call without the publishable key', async () => {
  assert.equal((await call({})).status, 401);
  assert.equal((await call({ apikey: 'sb_secret_test' })).status, 401);
  assert.equal((await call({ apikey: 'sb_publishable_wrong' })).status, 401);
});

Deno.test('takes the publishable key with or without a user JWT', async () => {
  // A GET gets past the key check and stops at the method check, so no network is needed.
  assert.equal((await call(APP, 'GET')).status, 405);
  assert.equal((await call({ ...APP, Authorization: 'Bearer not-a-jwt' }, 'GET')).status, 405);
});

Deno.test('answers a browser preflight with CORS headers', async () => {
  const res = await call({ Origin: 'https://touchline.example' }, 'OPTIONS');
  assert.equal(res.status, 204);
  assert.ok(res.headers.get('Access-Control-Allow-Origin'));
});

Deno.test('refuses a body without a URL, and URLs it will not fetch', async () => {
  const refused: [unknown, number, string][] = [
    [undefined, 400, 'Send the feed URL as { "url": "…" }.'],
    [{ link: 'https://example.com/rss' }, 400, 'Send the feed URL as { "url": "…" }.'],
    [
      { url: 'ftp://example.com/feed' },
      400,
      'Enter a feed URL that starts with http:// or https://.',
    ],
    [{ url: 'http://127.0.0.1/' }, 403, "That address isn't allowed."],
    [{ url: 'http://169.254.169.254/latest/meta-data/' }, 403, "That address isn't allowed."],
    [{ url: 'http://[::1]/' }, 403, "That address isn't allowed."],
    [{ url: 'http://localhost:54321/' }, 403, "That address isn't allowed."],
  ];
  for (const [body, status, error] of refused) {
    assert.deepEqual(await call(APP, 'POST', body).then((r) => [r.status, r.body]), [
      status,
      { error },
    ]);
  }
});
