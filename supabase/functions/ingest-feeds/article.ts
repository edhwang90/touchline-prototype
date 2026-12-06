// Reads the opening paragraphs of a story's article, to tell what the story is about when its
// headline doesn't say. Nothing read here is stored: the caller classifies the story and finds its
// player from the paragraphs, then drops them.
import { fetchPageText } from '../read-feed/guard.ts';
import { toText } from './feed.ts';

/** At most this many opening paragraphs. Clickbait names its real subject by the second or third. */
const LEAD_PARAGRAPHS = 4;
/** Shorter paragraphs are captions, bylines and buttons, not the story. */
const MIN_PARAGRAPH = 80;

// Where a page marks its article's body. Sites put author bios and sign-up boxes before it.
const BODY_START =
  /<(?:article|div|section|main)\b[^>]*(?:itemprop=["']articleBody["']|(?:id|class)=["'][^"']*(?:article[-_]?body|entry[-_]content|post[-_]content|story[-_]body|article__body|article[-_]content|content[-_]body|body[-_]text)[^"']*["'])[^>]*>/i;
// Paragraphs about the page, not the story.
const BOILERPLATE =
  /newsletter|sign up|subscribe|by submitting|read more|cookie|privacy policy|terms (?:and|&) conditions|all rights reserved/i;

/**
 * An article page's opening paragraphs as plain text: the first long `<p>`s after the article's
 * body starts (else after its first `<article>`, else anywhere), skipping boilerplate. Empty when
 * the page has none.
 */
export const leadOf = (html: string): string[] => {
  const marked = BODY_START.exec(html)?.index ?? -1;
  const start = marked >= 0 ? marked : Math.max(html.search(/<article[\s>]/i), 0);
  const lead: string[] = [];
  for (const match of html.slice(start).matchAll(/<p[\s>][\s\S]*?<\/p>/gi)) {
    const text = toText(match[0]);
    if (text.length >= MIN_PARAGRAPH && !BOILERPLATE.test(text)) lead.push(text);
    if (lead.length === LEAD_PARAGRAPHS) break;
  }
  return lead;
};

/**
 * The opening paragraphs of the article at `url`, read with read-feed's checks (public addresses
 * only, 10 s, 2 MB), or null when it couldn't be read.
 */
export const readLead = async (url: string): Promise<string[] | null> => {
  try {
    return leadOf(await fetchPageText(url));
  } catch {
    return null;
  }
};

/** Reads the articles at `urls`, `concurrency` at a time: each url's lead, or null (see `readLead`). */
export const readLeads = async (
  urls: string[],
  concurrency = 6,
): Promise<Map<string, string[] | null>> => {
  const leads = new Map<string, string[] | null>();
  const queue = [...urls];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let url = queue.shift(); url !== undefined; url = queue.shift()) {
        leads.set(url, await readLead(url));
      }
    }),
  );
  return leads;
};
