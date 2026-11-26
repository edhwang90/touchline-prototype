import type { Database } from '@/types/database.types';
import { toStory } from '../services/feedService';
import type { Story } from '../types/feed.types';
import storyRows from './stories.json';

type StoryRow = Database['public']['Tables']['stories']['Row'];

/** The mock stories as parsed app `Story` objects, for tests and Storybook. */
export const storyFixtures: Story[] = (storyRows as StoryRow[]).map(toStory);

/** Returns the first mock story of a given type. */
export const fixtureOfType = (type: Story['type']): Story => {
  const story = storyFixtures.find((s) => s.type === type);
  if (!story) throw new Error(`No mock story of type ${type}`);
  return story;
};
