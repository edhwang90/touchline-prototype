import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useRole } from '@/features/auth';
import { parseHttpUrl } from '@/utils';
import { newsSourcesService } from '../services/newsSourcesService';
import type { CoverTag, NewsSource, NewsSourcePatch } from '../types/settings.types';
import { useCoverTags } from './useCoverTags';
import { PER_PAGE, usePager } from './usePager';
import { usePatchRow } from './usePatchRow';

/** Query keys for news sources. */
export const newsSourcesKeys = {
  all: ['settings', 'news-sources'] as const,
};

/** A listed news source, with everything its row shows. */
export interface SourceRow extends NewsSource {
  /** e.g. "Official site (Liverpool)": tells same-named sources apart in control names. */
  label: string;
  /** "23 this month", "Just added" or "Paused". */
  activity: string;
  tags: CoverTag[];
}

/** "Official site (Liverpool)", or just the name when it covers nothing in particular. */
export const sourceLabel = (source: NewsSource): string =>
  source.covers.length ? `${source.name} (${source.covers.join(', ')})` : source.name;

/** How busy a source is: paused, not read yet, or its stories this month. */
export const sourceActivity = (source: NewsSource): string => {
  if (!source.enabled) return 'Paused';
  if (source.storiesThisMonth === null) return 'Just added';
  return `${source.storiesThisMonth} this month`;
};

/**
 * Splits sources into the user's list, in the order they were added, and the suggestions: every
 * catalog source they don't list, ones with a reason first. So a removed source can always come
 * back, and feeds the admin adds reach guests.
 */
export const buildNewsSources = (sources: NewsSource[]) => ({
  listed: sources
    .filter((s) => s.addedAt !== null)
    .sort((a, b) => (a.addedAt ?? '').localeCompare(b.addedAt ?? '')),
  suggestions: sources
    .filter((s) => s.addedAt === null)
    .sort((a, b) => Number(b.suggestionReason !== null) - Number(a.suggestionReason !== null)),
});

/** News sources: the list five at a time, switches, ratings, remove, suggestions and Add feed. */
export const useNewsSources = () => {
  const query = useQuery({
    queryKey: newsSourcesKeys.all,
    queryFn: newsSourcesService.getSources,
  });
  const queryClient = useQueryClient();
  const patch = usePatchRow<NewsSource, NewsSourcePatch>(
    newsSourcesKeys.all,
    newsSourcesService.update,
  );
  const addByUrl = useMutation({
    mutationFn: newsSourcesService.addByUrl,
    onSettled: () => queryClient.invalidateQueries({ queryKey: newsSourcesKeys.all }),
  });
  const coverTags = useCoverTags();
  const isAdmin = useRole() === 'admin';
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  const sources = query.data ?? [];
  const { listed, suggestions } = buildNewsSources(sources);
  const pager = usePager('sources', listed);

  const change = (source: NewsSource, changes: Partial<NewsSourcePatch>) =>
    patch.mutate(
      {
        id: source.id,
        patch: {
          enabled: source.enabled,
          rating: source.rating,
          addedAt: source.addedAt,
          ...changes,
        },
      },
      // The feed and rumours filter and rate by this list: refetch them when next shown.
      { onSettled: () => void queryClient.invalidateQueries({ refetchType: 'none' }) },
    );

  // A new source goes to the end of the list, so show the last page.
  const showNewest = () => pager.setPage(Math.floor(listed.length / PER_PAGE));

  // An unlisted source carries the catalog's default rating, so it's added at that.
  const add = (source: NewsSource) => {
    change(source, { addedAt: new Date().toISOString(), enabled: true });
    showNewest();
  };

  const submitUrl = () => {
    const link = parseHttpUrl(url);
    const existing = link && sources.find((s) => s.url === link.url);
    if (!link) {
      setUrlError('Enter a feed URL that starts with http:// or https://.');
    } else if (existing?.addedAt) {
      setUrlError(`${sourceLabel(existing)} is already in your sources.`);
    } else if (existing) {
      // A suggestion or a removed source: add the row that's already there.
      add(existing);
      setUrl('');
    } else {
      addByUrl.mutate(
        { name: link.host, url: link.url },
        { onSuccess: () => setUrl(''), onError: (error) => setUrlError(error.message) },
      );
      showNewest();
    }
  };

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
    pagination: pager.pagination,
    setPage: pager.setPage,
    sources: pager.rows.map((s): SourceRow => ({
      ...s,
      label: sourceLabel(s),
      activity: sourceActivity(s),
      tags: coverTags(s.covers),
    })),
    suggestions,
    setEnabled: (source: NewsSource, enabled: boolean) => change(source, { enabled }),
    setRating: (source: NewsSource, rating: number) => change(source, { rating }),
    remove: (source: NewsSource) => change(source, { addedAt: null }),
    add,
    url,
    setUrl: (value: string) => {
      setUrl(value);
      setUrlError(null);
    },
    urlError,
    submitUrl,
    /** Only the admin adds feeds by URL. Everyone else picks from the catalog. */
    canAddByUrl: isAdmin,
  } as const;
};

/** Everything the News sources section needs, as returned by `useNewsSources`. */
export type NewsSourcesState = ReturnType<typeof useNewsSources>;
