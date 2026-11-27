import { type CreatorRow, toCreator } from '../services/creatorsService';
import { type NewsSourceRow, toNewsSource } from '../services/newsSourcesService';
import { type AppSettingsRow, toScoresSettings } from '../services/scoresProviderService';
import type { Creator, NewsSource, ScoresSettings } from '../types/settings.types';
import settingsRow from './appSettings.json';
import creatorRows from './creators.json';
import sourceRows from './newsSources.json';

/** The mock news sources as parsed `NewsSource` objects, for tests and Storybook. */
export const newsSourceFixtures: NewsSource[] = (sourceRows as NewsSourceRow[]).map(toNewsSource);

/** The mock creators as parsed `Creator` objects, for tests and Storybook. */
export const creatorFixtures: Creator[] = (creatorRows as CreatorRow[]).map(toCreator);

/** The mock scores provider setup (football-data.org, key ending 3f9a, every 15 s). */
export const scoresSettingsFixture: ScoresSettings = toScoresSettings(
  settingsRow as AppSettingsRow,
);
