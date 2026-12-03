import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRole } from '@/features/auth';
import { useFollowTargets } from '@/features/following';
import { parseHttpUrl } from '@/utils';
import { PLATFORM } from '../schemas/creator.schema';
import { coversIn, creatorSearchService } from '../services/creatorSearchService';
import { creatorsService } from '../services/creatorsService';
import type { CoverTag, Creator } from '../types/settings.types';
import { useCoverTags } from './useCoverTags';
import { PER_PAGE, usePager } from './usePager';
import { usePatchRow } from './usePatchRow';

/** Query keys for journalists and creators. */
export const creatorsKeys = {
  all: ['settings', 'creators'] as const,
  // Not under `all`: refetching creators after a follow must not search again and spend YouTube's
  // daily quota.
  search: (submitted: string | null) => ['settings', 'creator-search', submitted] as const,
};

/** Suggested people and shows shown under the list. */
export const CREATOR_SUGGESTIONS = 4;

/** A followed creator as its row shows it, like a news source's row. */
export interface FollowedCreator extends Creator {
  /** The badge after the name: their platform. */
  kindLabel: string;
  /** The line under the name: the feed Touchline reads, else their handle. */
  detail: string;
  /** "Paused" while switched off. */
  activity: string;
  tags: CoverTag[];
}

/** What the user can change on a followed creator. */
type CreatorPatch = Partial<Pick<Creator, 'enabled' | 'rating'>>;

/**
 * Splits creators into those followed, in follow order, and the first few suggestions: catalog
 * creators marked suggested that the user doesn't follow, under this or another entry.
 */
export const buildCreators = (creators: Creator[]) => {
  const followed = creators
    .filter((c) => c.followedAt !== null)
    .sort((a, b) => (a.followedAt ?? '').localeCompare(b.followedAt ?? ''));
  const followedFeeds = new Set(followed.map((c) => c.feedUrl));
  return {
    followed,
    suggestions: creators
      .filter(
        (c) =>
          c.kind === 'catalog' &&
          c.suggested &&
          c.followedAt === null &&
          !(c.feedUrl && followedFeeds.has(c.feedUrl)),
      )
      .slice(0, CREATOR_SUGGESTIONS),
  };
};

/** Follows or unfollows a creator, on screen straight away. */
export const useSetCreatorFollowed = () => {
  const patch = usePatchRow<Creator, Pick<Creator, 'followedAt'>>(
    creatorsKeys.all,
    (id, { followedAt }) => creatorsService.setFollowedAt(id, followedAt),
  );
  const queryClient = useQueryClient();
  return (id: string, followed: boolean) => {
    const name =
      queryClient.getQueryData<Creator[]>(creatorsKeys.all)?.find((c) => c.id === id)?.name ??
      'them';
    patch.mutate(
      { id, patch: { followedAt: followed ? new Date().toISOString() : null } },
      { onSuccess: () => toast.success(followed ? `Following ${name}` : `Unfollowed ${name}`) },
    );
  };
};

// Add feed's stars start empty: the user picks a rating rather than accepting one.
const NO_RATING = 0;

/**
 * Journalists & creators, laid out like News sources: who the user follows five at a time, each
 * with its switch, rating and remove, suggestions, and Add feed, which follows a pasted Apple
 * Podcasts, YouTube or feed link. The admin's links join the shared catalog, at the stars picked
 * as its default rating; everyone else's are kept in this browser.
 */
export const useCreators = () => {
  const query = useQuery({ queryKey: creatorsKeys.all, queryFn: creatorsService.getCreators });
  const queryClient = useQueryClient();
  const setFollowed = useSetCreatorFollowed();
  const patch = usePatchRow<Creator, CreatorPatch>(creatorsKeys.all, creatorsService.update);
  const { targets } = useFollowTargets();
  const isAdmin = useRole() === 'admin';
  const coverTags = useCoverTags();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [rating, setRating] = useState(NO_RATING);
  const [error, setError] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);

  const creators = query.data ?? [];
  const { followed, suggestions } = buildCreators(creators);
  const pager = usePager('creators', followed);

  // Named the way the link's directory or feed names it, unless the user typed a name.
  const addByLink = useMutation({
    mutationFn: async (link: { url: string; name: string; rating: number }) => {
      const found = await creatorSearchService.resolveLink(link.url);
      const creator = { ...found, name: link.name || found.name };
      const known = creators.filter((c) => c.feedUrl === creator.feedUrl);
      const following = known.find((c) => c.followedAt !== null);
      if (following) throw new Error(`${following.name} is already in who you follow.`);
      const inCatalog = known.find((c) => c.kind === 'catalog');
      if (inCatalog) {
        // Follow the catalog's creator rather than a copy of it, at the stars picked.
        await creatorsService.setFollowedAt(inCatalog.id, new Date().toISOString());
        await creatorsService.update(inCatalog.id, { rating: link.rating });
        return `${inCatalog.name} is already in the catalog, so it’s been followed from there.`;
      }
      const covers = coversIn(
        [creator.name, creator.handle].join(' '),
        targets.map((t) => t.name),
      );
      const toAdd = { ...creator, covers, rating: link.rating };
      await (isAdmin ? creatorsService.addToCatalog(toAdd) : creatorsService.addOwn(toAdd));
      return `Following ${creator.name}`;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: creatorsKeys.all }),
  });

  /** Saves a change to a followed creator, then confirms it with `done`. */
  const change = (creator: Creator, changes: CreatorPatch, done: string) =>
    patch.mutate({ id: creator.id, patch: changes }, { onSuccess: () => toast.success(done) });

  // A new creator goes to the end of the list, so show the last page.
  const showNewest = () => pager.setPage(Math.floor(followed.length / PER_PAGE));

  const clearForm = () => {
    setUrl('');
    setName('');
    setRating(NO_RATING);
    setRatingError(null);
  };

  const submit = () => {
    if (addByLink.isPending) return;
    setRatingError(null);
    const link = parseHttpUrl(url);
    if (!link) return setError('Enter a link that starts with http:// or https://.');
    setError(null);
    if (rating === NO_RATING) return setRatingError('Pick a star rating for the creator.');
    addByLink.mutate(
      { url: link.url, name: name.trim(), rating },
      {
        onSuccess: (message) => {
          clearForm();
          toast.success(message);
          showNewest();
        },
        // The link stays so it can be fixed.
        onError: (failure) => setError(failure.message),
      },
    );
  };

  const toRow = (c: Creator): FollowedCreator => ({
    ...c,
    kindLabel: PLATFORM[c.platform].label,
    detail: c.feedUrl ?? c.handle ?? '',
    activity: c.enabled ? '' : 'Paused',
    tags: coverTags(c.covers),
  });

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
    followedCount: followed.length,
    pagination: pager.pagination,
    setPage: pager.setPage,
    followed: pager.rows.map(toRow),
    suggestions,
    /** Follows a suggestion, and shows it at the end of the list. */
    follow: (id: string) => {
      setFollowed(id, true);
      showNewest();
    },
    setEnabled: (creator: Creator, enabled: boolean) =>
      change(creator, { enabled }, `${creator.name} turned ${enabled ? 'on' : 'off'}`),
    setRating: (creator: Creator, value: number) =>
      change(
        creator,
        { rating: value },
        `Rated ${creator.name} ${value} ${value === 1 ? 'star' : 'stars'}`,
      ),
    /** Unfollows: an own creator is deleted, a catalog one goes back to the suggestions. */
    remove: (creator: Creator) => setFollowed(creator.id, false),
    /** The Add feed form: a link, an optional name and its stars. */
    addFeed: {
      url,
      setUrl: (value: string) => {
        setUrl(value);
        setError(null);
      },
      name,
      setName,
      /** 0 until the user picks stars. */
      rating,
      setRating: (value: number) => {
        setRating(value);
        setRatingError(null);
      },
      submit,
      isChecking: addByLink.isPending,
      /** For the polite live region while the link is checked. What was saved shows as a toast. */
      status: addByLink.isPending ? 'Checking…' : '',
      /** Why the link was refused or couldn't be read, or null. */
      error,
      /** Asks for stars when a creator is added without any, or null. */
      ratingError,
    },
  } as const;
};

/** Everything the Journalists & creators section needs, as returned by `useCreators`. */
export type CreatorsState = ReturnType<typeof useCreators>;
