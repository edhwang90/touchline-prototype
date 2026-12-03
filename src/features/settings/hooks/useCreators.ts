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
import { usePager } from './usePager';
import { usePatchRow } from './usePatchRow';

/** Query keys for journalists and creators. */
export const creatorsKeys = {
  all: ['settings', 'creators'] as const,
  // Not under `all`: refetching creators after a follow must not search again and spend YouTube's
  // daily quota.
  search: (submitted: string | null) => ['settings', 'creator-search', submitted] as const,
};

/** Suggested people and shows shown under "You follow". */
export const CREATOR_SUGGESTIONS = 4;

/** A followed creator, with everything their card shows. */
export interface CreatorCard extends Creator {
  subtitle: string;
  via: string;
  tags: CoverTag[];
}

/**
 * The line under a creator's name: their handle, plus their focus when no club or league tag
 * says it already. Creators found by search have no handle, so it's their reach instead.
 */
export const creatorSubtitle = (creator: Creator): string => {
  if (!creator.handle) return creator.stat ?? '';
  if (creator.covers.length || !creator.focus) return creator.handle;
  return `${creator.handle} · ${creator.focus}`;
};

/** How they came to be followed: from search, or the feed Touchline reads. */
export const creatorVia = (creator: Creator): string =>
  creator.foundVia ? 'added from search' : PLATFORM[creator.platform].feedVia;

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

/** Journalists & creators: who you follow five at a time, suggestions, and "Have a link?". */
export const useCreators = () => {
  const query = useQuery({ queryKey: creatorsKeys.all, queryFn: creatorsService.getCreators });
  const queryClient = useQueryClient();
  const setFollowed = useSetCreatorFollowed();
  const { targets } = useFollowTargets();
  // Named and fed the way the link's directory or feed names it, then added like a search result.
  const addByLink = useMutation({
    mutationFn: async (url: string) => {
      const creator = await creatorSearchService.resolveLink(url);
      const covers = coversIn(
        [creator.name, creator.handle].join(' '),
        targets.map((t) => t.name),
      );
      await creatorsService.addToCatalog({ ...creator, covers });
      return creator;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: creatorsKeys.all }),
  });
  const coverTags = useCoverTags();
  const isAdmin = useRole() === 'admin';
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const { followed, suggestions } = buildCreators(query.data ?? []);
  const pager = usePager('creators', followed);

  const submitLink = () => {
    const parsed = parseHttpUrl(link);
    if (!parsed) {
      setLinkError('Enter a link that starts with http:// or https://.');
      return;
    }
    addByLink.mutate(parsed.url, {
      onSuccess: (added) => {
        setLink('');
        toast.success(`Added ${added.name}`);
      },
      onError: (error) => setLinkError(error.message),
    });
  };

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
    followedCount: followed.length,
    pagination: pager.pagination,
    setPage: pager.setPage,
    followed: pager.rows.map((c): CreatorCard => ({
      ...c,
      subtitle: creatorSubtitle(c),
      via: creatorVia(c),
      tags: coverTags(c.covers),
    })),
    suggestions,
    follow: (id: string) => setFollowed(id, true),
    unfollow: (id: string) => setFollowed(id, false),
    link,
    setLink: (value: string) => {
      setLink(value);
      setLinkError(null);
    },
    linkError,
    submitLink,
    /** Only the admin adds creators from a link. Everyone else follows from the directory. */
    canAddByLink: isAdmin,
  } as const;
};

/** Everything the Journalists & creators section needs, as returned by `useCreators`. */
export type CreatorsState = ReturnType<typeof useCreators>;
