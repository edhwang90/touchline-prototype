import { MOCK_NOW, toChannelResults, toPodcastResults } from '../services/creatorSearchService';
import { type CreatorRow, toCreator, type UserCreatorRow } from '../services/creatorsService';
import {
  type NewsSourceRow,
  toNewsSource,
  type UserSourceRow,
} from '../services/newsSourcesService';
import type { Creator, CreatorResult, NewsSource } from '../types/settings.types';
import appleSearch from './appleSearch.json';
import creatorRows from './creators.json';
import sourceRows from './newsSources.json';
import userCreatorRows from './userCreators.json';
import userSourceRows from './userSources.json';
import youtubeSearch from './youtubeSearch.json';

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

/**
 * Everything the mock directories find, podcasts first: the soccer podcasts active as of
 * `MOCK_NOW`, then the channels, as an unfiltered search would list them.
 */
export const creatorResultFixtures: CreatorResult[] = [
  ...toPodcastResults(appleSearch, MOCK_NOW),
  ...toChannelResults(youtubeSearch),
];
