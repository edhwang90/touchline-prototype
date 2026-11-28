import assert from 'node:assert/strict';

// verify_jwt is off, so this check is all that stops anyone else from running the function.
Deno.env.set('SUPABASE_URL', 'http://localhost:54321');
Deno.env.set(
  'SUPABASE_SECRET_KEYS',
  JSON.stringify({ default: 'sb_secret_default_test', cron: 'sb_secret_cron_test' }),
);
Deno.env.set('SUPABASE_PUBLISHABLE_KEYS', JSON.stringify({ default: 'sb_publishable_test' }));
const { default: handler } = await import('./index.ts');

const call = (headers: Record<string, string>, method = 'POST') =>
  handler.fetch(new Request('http://localhost/functions/v1/ingest-feeds', { method, headers }));

Deno.test('refuses a call with no key', async () => {
  const res = await call({});
  assert.equal(res.status, 401);
  await res.body?.cancel();
});

Deno.test('refuses the publishable key, and secret keys other than cron', async () => {
  for (const apikey of ['sb_publishable_test', 'sb_secret_default_test', 'sb_secret_wrong']) {
    const res = await call({ apikey });
    assert.equal(res.status, 401, apikey);
    await res.body?.cancel();
  }
});

Deno.test('lets the cron secret key through', async () => {
  // A GET gets past the key check and stops at the handler's method check, so no database is needed.
  const res = await call({ apikey: 'sb_secret_cron_test' }, 'GET');
  assert.equal(res.status, 405);
  await res.body?.cancel();
});
