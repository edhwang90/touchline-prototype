// Reads the opening and closing paragraphs of a story's article, to tell what the story is about
// when its headline doesn't say. Nothing read here is stored: the caller classifies the story and
// finds its player from the paragraphs, then drops them.
import { fetchPageText } from '../read-feed/guard.ts';
import { toText } from './feed.ts';

/** At most this many opening paragraphs. Clickbait names its real subject by the second or third. */
const LEAD_PARAGRAPHS = 4;
/** At most this many closing paragraphs, after the opening ones. */
const TAIL_PARAGRAPHS = 3;
/** Shorter paragraphs are captions, bylines and buttons, not the story. */
const MIN_PARAGRAPH = 80;

// Where a page marks its article's body. Sites put author bios and sign-up boxes before it.
const BODY_START =
  /<(article|div|section|main)\b[^>]*(?:itemprop=["']articleBody["']|(?:id|class)=["'][^"']*(?:article[-_]?body|entry[-_]content|post[-_]content|story[-_]body|article__body|article[-_]content|content[-_]body|body[-_]text)[^"']*["'])[^>]*>/i;
// Paragraphs about the page, not the story.
const BOILERPLATE =
  /newsletter|sign up|subscribe|by submitting|read more|read next|try a quiz|preferred source|cookie|privacy policy|terms (?:and|&) conditions|all rights reserved/i;

// The long, non-boilerplate `<p>`s of `html` as plain text, at most `limit` of them.
const storyParagraphs = (html: string, limit = Infinity): string[] => {
  const found: string[] = [];
  for (const match of html.matchAll(/<p[\s>][\s\S]*?<\/p>/gi)) {
    if (found.length === limit) break;
    const text = toText(match[0]);
    if (text.length >= MIN_PARAGRAPH && !BOILERPLATE.test(text)) found.push(text);
  }
  return found;
};

// Where the element that `open` starts is closed, counting nested tags of its name, so a div inside
// the body doesn't end it. -1 when the page is cut off first.
const closeOf = (html: string, open: RegExpExecArray): number => {
  const tags = new RegExp(`<(/?)${open[1]}\\b[^>]*>`, 'gi');
  tags.lastIndex = open.index + open[0].length;
  let depth = 1;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return tag.index;
  }
  return -1;
};

/**
 * An article page's opening and closing paragraphs as plain text, skipping boilerplate: the first
 * long `<p>`s after the article's body starts (else after its first `<article>`, else anywhere),
 * then the last ones before that element closes. Comments and related stories follow the body, so
 * a page with no body element, or cut off before it closes, gives its opening paragraphs only.
 * Empty when the page has none.
 */
export const leadOf = (html: string): string[] => {
  const open = BODY_START.exec(html) ?? /<(article)[\s>]/i.exec(html);
  const start = open?.index ?? 0;
  const opening = storyParagraphs(html.slice(start), LEAD_PARAGRAPHS);
  const end = open ? closeOf(html, open) : -1;
  // The body's first paragraphs are the opening ones, so the tail comes after them.
  const later = end < 0 ? [] : storyParagraphs(html.slice(start, end)).slice(LEAD_PARAGRAPHS);
  return [...opening, ...later.slice(-TAIL_PARAGRAPHS)];
};

/**
 * The opening and closing paragraphs of the article at `url`, read with read-feed's checks (public
 * addresses only, 10 s, 2 MB), or null when it couldn't be read.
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
