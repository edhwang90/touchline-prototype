// Classifies a feed item as news, a transfer or a rumor, from the words in it.
import type { FeedItem } from './feed.ts';

/** A story's kind, as the `story_type` enum names it. */
export type StoryType = 'news' | 'transfer' | 'rumor';

/**
 * A case-insensitive regex for any of the phrases, as whole words. A space in a phrase matches any
 * run of whitespace, and a phrase may hold regex syntax.
 */
export const anyOf = (phrases: string[]): RegExp =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${phrases.join('|').replace(/ /g, '\\s+')})(?![\\p{L}\\p{N}])`,
    'iu',
  );

/** Words for a club's interest in a player. Rumor words here, and the interest stance in reports. */
export const INTEREST_WORDS = [
  'linked',
  'links',
  'interest',
  'interested',
  'eye',
  'eyes',
  'eyeing',
  'target',
  'targets',
  'targeting',
  'monitor',
  'monitors',
  'monitoring',
  'keen',
  'tracking',
  'scout',
  'scouting',
  'want',
  'wants',
];

/** Words for clubs talking about a move. Rumor words here, and the talks stance in reports. */
export const TALKS_WORDS = [
  'bid',
  'bids',
  'offer',
  'offers',
  'offered',
  'approach',
  'talks',
  'make contact',
  'makes contact',
  'made contact',
];

/** Words for an agreed fee. Transfer words here, and the fee_agreed stance in reports. */
export const FEE_AGREED_WORDS = ['agree fee', 'agrees fee', 'agreed fee', 'fee agreed'];

// Hedged or intent words: a move that may or may not happen. "Could", "set to" and the like
// count only before a move verb, so "could hand them the title" stays news.
const RUMOR = anyOf([
  ...INTEREST_WORDS,
  ...TALKS_WORDS,
  'consider',
  'considers',
  'considering',
  'weighing',
  'plot',
  'plotting',
  'race for',
  'battle for',
  // Feeds write both spellings: British sources say "rumour".
  'rumor',
  'rumors',
  'rumour',
  'rumours',
  'gossip',
  'swoop',
  'chase',
  'hijack',
  'tipped',
  'likely to',
  'to sign',
  '(?:could|set to|close to|in line to|poised to|ready to|keen to|plans? to) (?:sign|join|leave|quit|move|complete|land)',
  'close to (?:signing|joining|a deal)',
]);

// A move that is done or agreed.
const TRANSFER = anyOf([
  ...FEE_AGREED_WORDS,
  'sign',
  'signs',
  'signed',
  'signing',
  'complete',
  'completes',
  'completed',
  'seal',
  'sealed',
  'join',
  'joins',
  'joined',
  'unveil',
  'unveiled',
  'here we go',
  'done deal',
  'deal done',
  'loan move',
  'loan deal',
  'permanent move',
  'permanent deal',
]);

/**
 * Classifies an item from its title: rumor words win over transfer words, so "Chelsea want to
 * sign X" is a rumor. When the title has neither, rumor words in the summary still make it a
 * rumor. Transfer words in a summary don't count: summaries recall old moves ("joined in 2025").
 */
export const classify = (item: FeedItem): StoryType => {
  if (RUMOR.test(item.title)) return 'rumor';
  if (TRANSFER.test(item.title)) return 'transfer';
  return RUMOR.test(item.summary) ? 'rumor' : 'news';
};

/** Headline wording for someone's take on a player, not news about him: clickbait's bait. */
export const BAIT = anyOf([
  'reacts? to',
  'reaction to',
  'verdict on',
  'breaks? (?:his |her |their )?silence',
  'message to',
  'just like',
]);

// Rumor wording in article prose: the headline words, less those prose uses for other things
// ("on target", "caught the eye", "we want to win", "title chase"), plus prose's own.
const RUMOR_PROSE = anyOf([
  ...INTEREST_WORDS.filter((word) => !/^(?:eye|eyes|target|targets|want|wants)$/.test(word)),
  ...TALKS_WORDS,
  'approached',
  'reportedly',
  'enquired',
  'inquired',
  'enquiry',
  'enquiries',
  'inquiry',
  'inquiries',
  'asked about',
  'consider',
  'considers',
  'considering',
  'weighing',
  'plot',
  'plotting',
  'lining up',
  'race for',
  'battle for',
  'rumor',
  'rumors',
  'rumour',
  'rumours',
  'swoop',
  'hijack',
  'tipped',
  'likely to',
  'pursuit',
  'pursue',
  'pursuing',
  'admirers',
  'suitors',
  'shortlist',
  'mooted',
  'potential destination',
  'move for',
  'step(?:s|ping|ped)? up',
  'ramp(?:s|ed)? up',
  'accelerate',
  'wants? to (?:sign|bring|land|join|leave|move)',
  'to sign',
  '(?:could|set to|close to|in line to|poised to|ready to|keen to|plans? to|push(?:ing)? to) (?:sign|join|leave|quit|move|complete|land)',
  'close to (?:signing|joining|a deal)',
  // Sourcing and scouting, which match reports don't use.
  'according to (?:a |the )?(?:new |latest |recent )?reports?',
  'reports? (?:claims?|suggests?|says?|states?)',
  'scouts',
  'keep(?:s|ing)? tabs',
  'wish\\s?list',
  'targeted',
  '(?:top|dream|main|primary|priority|transfer|january|summer) target',
  'target for',
  'the signature of',
  'available (?:to leave|for transfer|on loan)',
  'open to (?:offers|offloading|selling|letting)',
  'hoping to (?:sign|bring|land)',
]);

// Prose uses those words for other things too ("race for the title", "tracking back"), so they
// count only in a sentence that also names a move.
const MOVE = anyOf([
  'sign',
  'signs',
  'signed',
  'signing',
  'transfer',
  'move',
  'switch',
  'deal',
  'loan',
  'fee',
  'swoop',
  'window',
  'join',
  'joins',
  'joining',
  'leave',
  'leaves',
  'leaving',
  'exit',
  'departure',
  'release clause',
  // anyOf reads a space as \s+, so an optional space is \s?.
  '[£€$]\\s?\\d[\\d.,]*(?:m|bn|k)?',
]);

// A move done. Hedges ("could have signed") aren't, and neither is "joined the race".
const DONE = anyOf([
  ...FEE_AGREED_WORDS,
  '(?<!(?:could|would|should|might|may|must|will|not|never) )(?:has|have) (?:now |officially |just |finally )?(?:signed|joined|completed|sealed)',
  '(?:has|have) (?:now |officially |just )?(?:announced|confirmed) the (?:signing|arrival|capture)',
  'here we go',
  'done deal',
  'deal done',
  'unveiled as',
]);

/** The paragraphs' sentences, in order. */
export const sentences = (paragraphs: string[]): string[] =>
  paragraphs.flatMap((paragraph) => paragraph.split(/(?<=[.!?])\s+/));

/**
 * Classifies a story from its article's opening paragraphs (`lead`) and `type`, what the item's
 * own words make it (`classify`, or for a stored story, its stored type). The article outweighs
 * the item's words:
 * - A transfer: the opening paragraph says a move is done, in a sentence with no rumor wording.
 *   Later paragraphs don't count, since they recap old moves ("joined in 2025").
 * - A rumor, when `type` is one: the article has rumor wording anywhere. With none, the item's
 *   words meant something else ("eyes 'big chance'").
 * - A rumor, when it isn't: a sentence of the opening paragraph has rumor wording, and it or the
 *   headline names a move. Further down, where match reports mention rumors in passing, it takes
 *   two such sentences.
 * - A bait headline ("verdict on", "reacts to") doesn't count at all. Else news. With no lead,
 *   it's `type`. Classifying again with the type this returns gives the same type.
 */
export const classifyWithLead = (
  item: FeedItem,
  lead: string[],
  type: StoryType = classify(item),
): StoryType => {
  if (lead.length === 0) return type;
  const [opening, ...rest] = lead.map((paragraph) => sentences([paragraph]));
  if (opening.some((sentence) => DONE.test(sentence) && !RUMOR_PROSE.test(sentence))) {
    return 'transfer';
  }
  const bait = BAIT.test(item.title);
  if (!bait && type === 'rumor') {
    return lead.some((paragraph) => RUMOR_PROSE.test(paragraph)) ? 'rumor' : 'news';
  }
  const headlineMove = !bait && MOVE.test(item.title);
  const isRumorSentence = (sentence: string) =>
    RUMOR_PROSE.test(sentence) && (headlineMove || MOVE.test(sentence));
  if (opening.some(isRumorSentence)) return 'rumor';
  return rest.flat().filter(isRumorSentence).length >= 2 ? 'rumor' : 'news';
};
