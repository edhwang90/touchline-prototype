// Classifies a feed item as news, a transfer or a rumour, from the words in it.
import type { FeedItem } from './feed.ts';

/** A story's kind, as the `story_type` enum names it. */
export type StoryType = 'news' | 'transfer' | 'rumour';

// Case-insensitive, whole words. A space matches any run of whitespace.
const anyOf = (phrases: string[]): RegExp =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${phrases.join('|').replace(/ /g, '\\s+')})(?![\\p{L}\\p{N}])`,
    'iu',
  );

// Hedged or intent words: a move that may or may not happen. "Could", "set to" and the like
// count only before a move verb, so "could hand them the title" stays news.
const RUMOUR = anyOf([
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
  'consider',
  'considers',
  'considering',
  'weighing',
  'tracking',
  'scout',
  'scouting',
  'bid',
  'bids',
  'offer',
  'offers',
  'offered',
  'approach',
  'talks',
  'want',
  'wants',
  'plot',
  'plotting',
  'race for',
  'battle for',
  'rumour',
  'rumours',
  'gossip',
  'swoop',
  'chase',
  'hijack',
  'tipped',
  'make contact',
  'makes contact',
  'made contact',
  'likely to',
  'to sign',
  '(?:could|set to|close to|in line to|poised to|ready to|keen to|plans? to) (?:sign|join|leave|quit|move|complete|land)',
  'close to (?:signing|joining|a deal)',
]);

// A move that is done or agreed.
const TRANSFER = anyOf([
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
  'agree fee',
  'agrees fee',
  'agreed fee',
  'fee agreed',
  'here we go',
  'done deal',
  'deal done',
  'loan move',
  'loan deal',
  'permanent move',
  'permanent deal',
]);

/**
 * Classifies an item from its title: rumour words win over transfer words, so "Chelsea want to
 * sign X" is a rumour. When the title has neither, rumour words in the summary still make it a
 * rumour. Transfer words in a summary don't count: summaries recall old moves ("joined in 2025").
 */
export const classify = (item: FeedItem): StoryType => {
  if (RUMOUR.test(item.title)) return 'rumour';
  if (TRANSFER.test(item.title)) return 'transfer';
  return RUMOUR.test(item.summary) ? 'rumour' : 'news';
};
