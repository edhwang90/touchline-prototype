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
