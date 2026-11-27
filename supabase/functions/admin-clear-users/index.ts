// "Clear all users and their data" in Settings: deletes every non-admin auth user. Their profile
// and per-user rows go with them (on delete cascade). The admin's account and data, and the shared
// catalog, stories, rumours and matches stay. Only the admin may call it.
// Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from this function's env. Never returns them.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

const PER_PAGE = 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  );

  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller.user) return json({ error: 'Sign in first.' }, 401);

  const { data: me } = await admin
    .from('profiles')
    .select('role')
    .eq('user_id', caller.user.id)
    .maybeSingle();
  if (me?.role !== 'admin') return json({ error: 'Only the admin can clear users.' }, 403);

  const { data: admins, error: adminsError } = await admin
    .from('profiles')
    .select('user_id')
    .eq('role', 'admin');
  if (adminsError) return json({ error: adminsError.message }, 500);
  const keep = new Set(admins.map((p) => p.user_id));

  // Every non-admin auth user, including any whose profile is missing. Collect them all first:
  // deleting while paging would shift the pages.
  const ids: string[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) return json({ error: error.message }, 500);
    ids.push(...data.users.filter((u) => !keep.has(u.id)).map((u) => u.id));
    if (data.users.length < PER_PAGE) break;
  }

  // Safe to call again after a failure: it deletes whoever is left.
  let cleared = 0;
  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      return json({ error: `Cleared ${cleared} of ${ids.length}, then: ${error.message}` }, 500);
    }
    cleared += 1;
  }

  return json({ cleared });
});
