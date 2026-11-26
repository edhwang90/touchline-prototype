// Backs "Test connection" in Settings: checks the scores provider key without returning it.
// Not built yet: see "Data and Security" in CLAUDE.md.

Deno.serve(
  () =>
    new Response(JSON.stringify({ error: 'test-scores-provider is not built yet' }), {
      status: 501,
      headers: { 'Content-Type': 'application/json' },
    }),
);
