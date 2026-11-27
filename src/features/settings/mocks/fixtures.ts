import { type CreatorRow, toCreator, type UserCreatorRow } from '../services/creatorsService';
import {
  type NewsSourceRow,
  toNewsSource,
  type UserSourceRow,
} from '../services/newsSourcesService';
import { type AppSettingsRow, toScoresSettings } from '../services/scoresProviderService';
import type { Creator, NewsSource, ScoresSettings } from '../types/settings.types';
import settingsRow from './appSettings.json';
import creatorRows from './creators.json';
import sourceRows from './newsSources.json';
import userCreatorRows from './userCreators.json';
import userSourceRows from './userSources.json';

/** The mock source catalog, with the mock user's list, as parsed `NewsSource` objects. */
export const newsSourceFixtures: NewsSource[] = (sourceRows as NewsSourceRow[]).map((row) =>
  toNewsSource(
    row,
    (userSourceRows as UserSourceRow[]).find((m) => m.source_id === row.id),
  ),
);

/** The mock creators directory, with the mock user's follows, as parsed `Creator` objects. */
export const creatorFixtures: Creator[] = (creatorRows as CreatorRow[]).map((row) =>
  toCreator(
    row,
    (userCreatorRows as UserCreatorRow[]).find((f) => f.creator_id === row.id)?.followed_at ?? null,
  ),
);

/** The mock scores provider setup (football-data.org, key ending 3f9a, every 15 s). */
export const scoresSettingsFixture: ScoresSettings = toScoresSettings(
  settingsRow as AppSettingsRow,
);
