// Calls the scores provider at the refresh interval set in Settings and writes matches.
// The app gets live changes through Realtime. Reads the provider key from Supabase secrets only.
// Not built yet: see "Data and Security" in CLAUDE.md.

Deno.serve(
  () =>
    new Response(JSON.stringify({ error: 'poll-scores is not built yet' }), {
      status: 501,
      headers: { 'Content-Type': 'application/json' },
    }),
);
