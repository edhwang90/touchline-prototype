// "Delete my account" in Settings: deletes the calling user. Their profile and per-user rows go
// with them (on delete cascade). Refuses the admin with a 409.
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

  const { data: me, error: profileError } = await admin
    .from('profiles')
    .select('role')
    .eq('user_id', caller.user.id)
    .maybeSingle();
  if (profileError) return json({ error: profileError.message }, 500);
  if (me?.role === 'admin') {
    return json({ error: 'The admin account can’t be deleted here.' }, 409);
  }

  const { error } = await admin.auth.admin.deleteUser(caller.user.id);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
