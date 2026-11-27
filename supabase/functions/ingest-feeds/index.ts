// Reads the shared catalog of news sources and creators (RSS/Atom, podcast feeds, YouTube channel RSS)
// and writes stories and rumour reports. Not built yet: see "Data and Security" in CLAUDE.md.

Deno.serve(
  () =>
    new Response(JSON.stringify({ error: 'ingest-feeds is not built yet' }), {
      status: 501,
      headers: { 'Content-Type': 'application/json' },
    }),
);
