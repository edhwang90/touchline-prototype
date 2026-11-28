// A local check, never deployed (index.ts doesn't import it). Reads the sources and catalog over
// REST with the public key, fetches the live feeds, runs them through the same parse, tag,
// classify and pipeline code as index.ts, and prints what it would write. It writes nothing.
//
//   SUPABASE_URL=… SUPABASE_ANON_KEY=… deno run --allow-net --allow-env dry_run.ts [samples]
import type { StoryType } from './classify.ts';
import { parseFeed } from './feed.ts';
import { parseSources, type SkipReason, type StoryRow, toStoryRows } from './pipeline.ts';
import { createTagger, parseTargets } from './tagger.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY.');
const SAMPLES = Number(Deno.args[0]) || 20;

// Signed-out reads of the shared tables are allowed, so the public key is enough.
const read = async (path: string): Promise<unknown> => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY },
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};

// The same request index.ts makes.
const fetchFeedText = async (url: string): Promise<string> => {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FeedReader/1.0)' },
    redirect: 'follow',
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
};

const [sourceRows, targetRows] = await Promise.all([
  read('news_sources?select=id,name,url'),
  read('follow_targets?select=name,kind,detail'),
]);
const sources = parseSources(sourceRows);
const targets = parseTargets(targetRows);
const taggerStart = performance.now();
const tag = createTagger(targets);
const taggerMs = performance.now() - taggerStart;
const now = new Date();

const results = await Promise.all(
  sources.map(async (source) => {
    try {
      const xml = await fetchFeedText(source.url);
      const start = performance.now();
      const { items } = parseFeed(xml);
      const stories = toStoryRows(items, source, tag, now);
      return {
        source,
        items: items.length,
        ...stories,
        ms: performance.now() - start,
        error: null,
      };
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      return { source, items: 0, rows: [], skipped: null, ms: 0, error };
    }
  }),
);

const REASONS: SkipReason[] = ['no_link', 'no_title', 'too_old', 'untagged'];
console.log(`Catalog: ${targets.length} targets, tagger built in ${taggerMs.toFixed(1)} ms`);
console.log(`\nPer source (parse + tag + classify time, this machine)`);
for (const { source, items, rows, skipped, ms, error } of results) {
  const skips = skipped ? REASONS.map((reason) => `${reason} ${skipped[reason]}`).join(', ') : '';
  console.log(
    `  ${source.name.padEnd(16)} items ${String(items).padStart(3)}  tagged ${String(rows.length).padStart(3)}  ` +
      (error ? `ERROR ${error}` : `${skips}  ${ms.toFixed(1)} ms`),
  );
}

const rows = results.flatMap((result) => result.rows);
const byType: Record<StoryType, number> = { news: 0, transfer: 0, rumour: 0 };
for (const row of rows) byType[row.type]++;
console.log(
  `\nBy type: news ${byType.news}, transfer ${byType.transfer}, rumour ${byType.rumour} (${rows.length} stories)`,
);

const itemCount = results.reduce((sum, result) => sum + result.items, 0);
const untagged = results.reduce((sum, result) => sum + (result.skipped?.untagged ?? 0), 0);
const share = itemCount ? ((100 * untagged) / itemCount).toFixed(0) : '0';
console.log(`Untagged: ${untagged} of ${itemCount} items (${share}%)`);

// Take rows from each source in turn, so the sample shows every feed.
const queues = results.map((result) => [...result.rows]);
const sample: StoryRow[] = [];
while (sample.length < SAMPLES && queues.some((queue) => queue.length > 0)) {
  for (const queue of queues) {
    const row = queue.shift();
    if (row && sample.length < SAMPLES) sample.push(row);
  }
}
const sourceName = new Map(sources.map((source) => [source.id, source.name]));
console.log(`\nSample rows (${sample.length})`);
for (const row of sample) {
  console.log(
    `  ${row.type.padEnd(8)} ${row.club} | ${row.competition} | ${sourceName.get(row.source_id)} | ${row.published_at}\n` +
      `           ${row.headline}`,
  );
}
