import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useRole } from '@/features/auth';
import { type FollowTarget, useFollowTargets } from '@/features/following';
import { useSettingsStore } from '@/store';
import { PLATFORM, SEARCH_PLATFORMS } from '../schemas/creator.schema';
import { creatorSearchService } from '../services/creatorSearchService';
import { creatorsService, initialsOf } from '../services/creatorsService';
import type { CoverTag, Creator, CreatorResult, Discovery } from '../types/settings.types';
import { useCoverTags } from './useCoverTags';
import { creatorsKeys, useSetCreatorFollowed } from './useCreators';
import { usePager } from './usePager';

/** Search results shown per page. */
export const SEARCH_PER_PAGE = 7;

// The id prefix of a result Touchline doesn't know yet.
const UNKNOWN = 'result:';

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

/** A search result as the user sees it: as the creator Touchline already knows by its feed, if any. */
export interface FoundCreator extends CreatorResult {
  /** The known creator's id, or "result:" and the feed URL for one nobody follows from here yet. */
  id: string;
  initials: string;
  /** The catalog clubs and leagues it names. */
  covers: string[];
  followedAt: string | null;
}

/** Everything "Find people and shows" lists for a search. */
export interface CreatorSearchResults {
  /** "“kop”": the text searched. */
  label: string;
  /** How many results the search found, before any filter. */
  found: number;
  tabs: PlatformTab[];
  clubs: ClubPill[];
  /** Results for the picked club and platform. */
  results: FoundCreator[];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// As a whole word, ignoring case, so "Inter" isn't found in "International".
const names = (text: string, name: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, 'iu').test(text);

/**
 * Search results as the creators Touchline knows by the same feed: a followed one first, else the
 * catalog's. An own creator the user just unfollowed counts as unknown. Each result covers the
 * catalog clubs and leagues its name, handle or description names.
 */
export const toFoundCreators = (
  results: CreatorResult[],
  known: Creator[],
  targets: FollowTarget[],
): FoundCreator[] =>
  results.map((result) => {
    const same = known.filter(
      (c) => c.feedUrl === result.feedUrl && (c.kind === 'catalog' || c.followedAt !== null),
    );
    const match = same.find((c) => c.followedAt !== null) ?? same[0];
    const text = [result.name, result.handle, result.about].join(' ');
    return {
      ...result,
      id: match?.id ?? `${UNKNOWN}${result.feedUrl}`,
      initials: initialsOf(result.name),
      covers: targets.filter((t) => names(text, t.name)).map((t) => t.name),
      followedAt: match?.followedAt ?? null,
    };
  });

/**
 * The tabs, pills and results for the picked club and platform. The club filter applies first, so
 * the tab counts are for the picked club. The pills list followed clubs and leagues that some
 * result covers, in follow order.
 */
export const searchCreators = (
  found: FoundCreator[],
  targets: FollowTarget[],
  discovery: Discovery,
): CreatorSearchResults => {
  const inClub = found.filter((c) => !discovery.club || c.covers.includes(discovery.club));
  const clubNames = targets
    .filter((t) => t.followedAt !== null && found.some((c) => c.covers.includes(t.name)))
    .sort((a, b) => (a.followedAt ?? '').localeCompare(b.followedAt ?? ''))
    .map((t) => t.name);

  return {
    label: `“${discovery.submitted ?? ''}”`,
    found: found.length,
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
export interface SearchResult extends FoundCreator {
  tags: CoverTag[];
}

/**
 * "Find people and shows": the search modal, which searches Apple Podcasts and YouTube, filters by
 * platform and club, pages the results, and follows from them. A result nobody follows yet is added
 * when followed: to the shared catalog by the admin, in this browser by anyone else.
 */
export const useCreatorSearch = () => {
  const discovery = useSettingsStore((state) => state.discovery);
  const setDiscovery = useSettingsStore((state) => state.setDiscovery);
  const clear = useSettingsStore((state) => state.clearDiscovery);
  const isOpen = useSettingsStore((state) => state.discoveryOpen);
  const setOpen = useSettingsStore((state) => state.setDiscoveryOpen);
  const { submitted } = discovery;
  // Keyed by the text searched, so typing doesn't search, and each search runs once.
  const query = useQuery({
    queryKey: creatorsKeys.search(submitted),
    queryFn: () => creatorSearchService.search(submitted ?? ''),
    enabled: submitted !== null,
    staleTime: Infinity,
    retry: false,
  });
  const known = useQuery({ queryKey: creatorsKeys.all, queryFn: creatorsService.getCreators });
  const { targets } = useFollowTargets();
  const isAdmin = useRole() === 'admin';
  const queryClient = useQueryClient();
  const setCreatorFollowed = useSetCreatorFollowed();
  const add = useMutation({
    mutationFn: (result: FoundCreator) =>
      isAdmin ? creatorsService.addToCatalog(result) : creatorsService.addOwn(result),
    onSuccess: (_, result) => toast.success(`Following ${result.name}`),
    onError: (error) => toast.error(error.message),
    // Returned so the mutation stays pending until the refetched creators know the result.
    onSettled: () => queryClient.invalidateQueries({ queryKey: creatorsKeys.all }),
  });
  const coverTags = useCoverTags();

  // A result being added shows as followed straight away.
  const found = toFoundCreators(query.data?.results ?? [], known.data ?? [], targets).map((c) =>
    add.isPending && add.variables.feedUrl === c.feedUrl
      ? { ...c, followedAt: new Date(add.submittedAt).toISOString() }
      : c,
  );
  const search = searchCreators(found, targets, discovery);
  const pager = usePager('search', search.results, SEARCH_PER_PAGE);

  return {
    ...discovery,
    ...search,
    status:
      submitted === null ? 'idle' : query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    /** The directories this search couldn't reach while the other answered. */
    failed: query.data?.failed ?? [],
    retry: () => void query.refetch(),
    /** This page of the results for the picked club and platform. */
    results: pager.rows.map((c): SearchResult => ({ ...c, tags: coverTags(c.covers) })),
    pagination: pager.pagination,
    setPage: pager.setPage,
    setQuery: (value: string) => setDiscovery({ query: value }),
    /** Searches the box's trimmed text, on All and every club again. An empty box does nothing. */
    run: () => {
      const text = discovery.query.trim();
      if (text) setDiscovery({ submitted: text, platform: 'all', club: null });
    },
    clear,
    /** The search modal. Closing it keeps the search, so reopening shows the same results. */
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    setPlatform: (platform: Discovery['platform']) => setDiscovery({ platform }),
    setClub: (club: string | null) => setDiscovery({ club }),
    setFollowed: (id: string, followed: boolean) => {
      const result = found.find((c) => c.id === id);
      if (!result || !id.startsWith(UNKNOWN)) setCreatorFollowed(id, followed);
      else if (followed) add.mutate(result);
    },
  } as const;
};

/** Everything "Find people and shows" needs, as returned by `useCreatorSearch`. */
export type CreatorSearchState = ReturnType<typeof useCreatorSearch>;
