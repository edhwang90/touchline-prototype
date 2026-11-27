import { newsSourceFixtures } from '@/features/settings';
import { type StoryTableRow, toMyStories, toStory } from '../services/feedService';
import type { Story } from '../types/feed.types';
import storyRows from './stories.json';

/** The mock user's feed as parsed app `Story` objects, for tests and Storybook. */
export const storyFixtures: Story[] = toMyStories(
  storyRows as StoryTableRow[],
  newsSourceFixtures,
).map(toStory);

/** Returns the first mock story of a given type. */
export const fixtureOfType = (type: Story['type']): Story => {
  const story = storyFixtures.find((s) => s.type === type);
  if (!story) throw new Error(`No mock story of type ${type}`);
  return story;
};
