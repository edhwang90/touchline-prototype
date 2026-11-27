import { useQuery } from '@tanstack/react-query';
import { type FollowTarget, useFollowTargets } from '@/features/following';
import { useSettingsStore } from '@/store';
import { PLATFORM } from '../schemas/creator.schema';
import { creatorsService } from '../services/creatorsService';
import type { CoverTag, Creator, CreatorPlatform, Discovery } from '../types/settings.types';
import { useCoverTags } from './useCoverTags';
import { creatorsKeys, useSetCreatorFollowed } from './useCreators';

/** Platforms with a search tab, in tab order. X needs an API key, so it has none. */
export const SEARCH_PLATFORMS = [
  'podcast',
  'youtube',
  'bluesky',
  'mastodon',
  'newsletter',
] as const satisfies readonly CreatorPlatform[];

// Words that describe the kind of show rather than which one.
const STOP_WORDS = new Set(['podcast', 'podcasts', 'channel', 'channels', 'show', 'shows']);

/** One platform tab, with how many results it holds. */
export interface PlatformTab {
  value: Discovery['platform'];
  label: string;
  count: number;
}

/** One "Narrow to" pill. `club` is null for everything followed. */
export interface ClubPill {
  club: string | null;
  label: string;
  isPressed: boolean;
}

/** Everything "Find people and shows" lists for a search. */
export interface CreatorSearchResults {
  /** "“kop”", or "everything you follow" for an empty search. */
  label: string;
  tabs: PlatformTab[];
  clubs: ClubPill[];
  /** Results for the picked club and platform. */
  results: Creator[];
}

/**
 * Searches the creators found in directories. Every word of the query must appear in the name,
 * description, clubs or platform, ignoring words like "podcast". The club filter applies first,
 * so the tab counts are for the picked club. The pills list followed clubs and leagues that
 * someone in the directory covers, in follow order.
 */
export const searchCreators = (
  creators: Creator[],
  targets: FollowTarget[],
  discovery: Discovery,
): CreatorSearchResults => {
  const pool = creators.filter((c) => c.foundVia !== null);
  const query = discovery.query.trim();
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w));
  const matches = pool.filter((c) => {
    const text = [c.name, c.about, ...c.covers, PLATFORM[c.platform].label].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const inClub = matches.filter((c) => !discovery.club || c.covers.includes(discovery.club));
  const clubNames = targets
    .filter((t) => t.followedAt !== null && pool.some((c) => c.covers.includes(t.name)))
    .sort((a, b) => (a.followedAt ?? '').localeCompare(b.followedAt ?? ''))
    .map((t) => t.name);

  return {
    label: query ? `“${query}”` : 'everything you follow',
    tabs: [
      { value: 'all', label: 'All', count: inClub.length },
      ...SEARCH_PLATFORMS.map((p) => ({
        value: p,
        label: PLATFORM[p].tab,
        count: inClub.filter((c) => c.platform === p).length,
      })),
    ],
    clubs: [null, ...clubNames].map((club) => ({
      club,
      label: club ?? 'Everything I follow',
      isPressed: club === discovery.club,
    })),
    results: inClub.filter(
      (c) => discovery.platform === 'all' || c.platform === discovery.platform,
    ),
  };
};

/** A search result, with its club tags. */
export interface SearchResult extends Creator {
  tags: CoverTag[];
}

/** "Find people and shows": the search box, platform tabs, club pills, and follow from results. */
export const useCreatorSearch = () => {
  const query = useQuery({ queryKey: creatorsKeys.all, queryFn: creatorsService.getCreators });
  const { targets } = useFollowTargets();
  const discovery = useSettingsStore((state) => state.discovery);
  const setDiscovery = useSettingsStore((state) => state.setDiscovery);
  const clear = useSettingsStore((state) => state.clearDiscovery);
  const setFollowed = useSetCreatorFollowed();
  const coverTags = useCoverTags();
  const search = searchCreators(query.data ?? [], targets, discovery);

  return {
    ...discovery,
    ...search,
    results: search.results.map((c): SearchResult => ({ ...c, tags: coverTags(c.covers) })),
    setQuery: (value: string) => setDiscovery({ query: value }),
    run: () => setDiscovery({ searched: true }),
    clear,
    setPlatform: (platform: Discovery['platform']) => setDiscovery({ platform }),
    setClub: (club: string | null) => setDiscovery({ club }),
    setFollowed,
  } as const;
};

/** Everything "Find people and shows" needs, as returned by `useCreatorSearch`. */
export type CreatorSearchState = ReturnType<typeof useCreatorSearch>;
