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
 * Headline wording for someone's take on a player, not news about him: clickbait's bait. A story
 * whose headline has it is news, and its article is never read.
 */
export const BAIT = anyOf(['reacts to', 'verdict on', 'breaks silence', 'message to', 'just like']);

/**
 * Classifies an item from its title: rumor words win over transfer words, so "Chelsea want to
 * sign X" is a rumor. When the title has neither, rumor words in the summary still make it a
 * rumor. Transfer words in a summary don't count: summaries recall old moves ("joined in 2025").
 * A bait title makes it news, whatever else it says.
 */
export const classify = (item: FeedItem): StoryType => {
  if (BAIT.test(item.title)) return 'news';
  if (RUMOR.test(item.title)) return 'rumor';
  if (TRANSFER.test(item.title)) return 'transfer';
  return RUMOR.test(item.summary) ? 'rumor' : 'news';
};

// Rumor wording that prose keeps for rumors: a club's interest, scouting and sourcing. A chief
// scout is a pundit, not scouting.
const SURE_RUMOR_WORDS = [
  'linked',
  'interest',
  'interested',
  'monitor',
  'monitors',
  'monitoring',
  '(?<!(?:chief|head|head of) )(?:scout|scouts|scouting)',
  'keep(?:s|ing)? tabs',
  'enquired',
  'inquired',
  'admirers',
  'suitors',
  'shortlist',
  'mooted',
  'potential destination',
  'swoop',
  'hijack',
  'move for',
  'the signature of',
  '(?:top|dream|main|primary|priority|transfer|january|summer) target',
  'available (?:to leave|for transfer|on loan)',
  'open to (?:offers|offloading|selling|letting)',
  'according to (?:a |the )?(?:new |latest |recent )?reports?',
  'reports? (?:claims?|suggests?|says?|states?)',
];

// Rumor wording prose also uses for other things ("talks with his players", "a new approach",
// "keen to win", "race for the title"). Headline words that prose mostly uses for other things
// ("on target", "caught the eye", "we want to win", "title chase") aren't in either list.
const LOOSE_RUMOR_WORDS = [
  'links',
  'eyeing',
  'targeting',
  'keen',
  'tracking',
  ...TALKS_WORDS,
  'approached',
  'negotiations',
  'negotiating',
  'reportedly',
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
  'tipped',
  'likely to',
  'pursuit',
  'pursue',
  'pursuing',
  'step(?:s|ping|ped)? up',
  'ramp(?:s|ed)? up',
  'accelerate',
  'wants? to (?:sign|bring|land|join|leave|move)',
  'to sign',
  '(?:could|set to|close to|in line to|poised to|ready to|keen to|plans? to|push(?:ing)? to) (?:sign|join|leave|quit|move|complete|land)',
  'close to (?:signing|joining|a deal)',
  'wish\\s?list',
  'targeted',
  'target for',
  'hoping to (?:sign|bring|land)',
];

const SURE_RUMOR_PROSE = anyOf(SURE_RUMOR_WORDS);
const RUMOR_PROSE = anyOf([...SURE_RUMOR_WORDS, ...LOOSE_RUMOR_WORDS]);

// Words for a move, which rumor wording needs beside it to count, except sure wording in an article
// whose headline is a rumor (see classifyWithLead).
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
  'sell',
  'sells',
  'selling',
  'sale',
  'offload',
  'offloading',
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
 * - A rumor, when `type` is one: a sentence of the article has sure rumor wording ("interest",
 *   "scouts"), or looser wording ("talks", "keen") beside a move, in it or the headline. Without
 *   that, the item's words meant something else ("eyes 'big chance'", "plans Barcola talks" after
 *   a red card).
 * - A rumor, when it isn't: a sentence of the opening paragraph has rumor wording of either kind,
 *   and it or the headline names a move. Further down, where match reports mention rumors in
 *   passing, it takes two such sentences.
 * - Else news. With no lead, it's `type`. Classifying again with the type this returns gives the
 *   same type.
 * A bait headline ("verdict on", "reacts to") makes it news before the article counts at all.
 */
export const classifyWithLead = (
  item: FeedItem,
  lead: string[],
  type: StoryType = classify(item),
): StoryType => {
  if (BAIT.test(item.title)) return 'news';
  if (lead.length === 0) return type;
  const [opening, ...rest] = lead.map((paragraph) => sentences([paragraph]));
  if (opening.some((sentence) => DONE.test(sentence) && !RUMOR_PROSE.test(sentence))) {
    return 'transfer';
  }
  const headlineMove = MOVE.test(item.title);
  const isRumorSentence = (sentence: string) =>
    RUMOR_PROSE.test(sentence) && (headlineMove || MOVE.test(sentence));
  if (type === 'rumor') {
    const confirms = (sentence: string) =>
      SURE_RUMOR_PROSE.test(sentence) || isRumorSentence(sentence);
    return sentences(lead).some(confirms) ? 'rumor' : 'news';
  }
  if (opening.some(isRumorSentence)) return 'rumor';
  return rest.flat().filter(isRumorSentence).length >= 2 ? 'rumor' : 'news';
};
