import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRole } from '@/features/auth';
import { parseHttpUrl } from '@/utils';
import { SOURCE_KINDS } from '../schemas/newsSource.schema';
import { customFeedsService } from '../services/customFeedsService';
import { newsSourcesService } from '../services/newsSourcesService';
import type {
  CoverTag,
  CustomFeed,
  CustomFeedPatch,
  FeedCheck,
  NewsSource,
  NewsSourcePatch,
} from '../types/settings.types';
import { useCoverTags } from './useCoverTags';
import { PER_PAGE, usePager } from './usePager';
import { usePatchRow } from './usePatchRow';

/** Query keys for news sources. */
export const newsSourcesKeys = {
  all: ['settings', 'news-sources'] as const,
};

/** Query keys for the user's own feeds. Home reads them too. */
export const customFeedsKeys = {
  all: ['settings', 'custom-feeds'] as const,
};

/** A source in the user's list: a catalog source they list, or one of their own feeds. */
export type ListedSource = (NewsSource & { origin: 'catalog' }) | (CustomFeed & { origin: 'own' });

/** A listed source, with everything its row shows. */
export type SourceRow = ListedSource & {
  /** e.g. "Official site (Liverpool)": tells same-named sources apart in control names. */
  label: string;
  /** The source's kind ("Club"), or "Other" when it has none. */
  kindLabel: string;
  /** "23 this month", "Just added" or "Paused". Empty for the user's own feed while it's on. */
  activity: string;
  tags: CoverTag[];
  /** The user's own feeds can always be removed; catalog sources only by the admin. */
  removable: boolean;
};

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
 * Splits sources into the user's list, the catalog sources they list and their own feeds in the
 * order they were added, and the suggestions: every catalog source they don't list, ones with a
 * reason first. So a removed source can always come back, and sources new to the catalog reach
 * guests.
 */
export const buildNewsSources = (sources: NewsSource[], own: CustomFeed[]) => {
  const listed: ListedSource[] = [
    ...sources.filter((s) => s.addedAt !== null).map((s) => ({ ...s, origin: 'catalog' as const })),
    ...own.map((feed) => ({ ...feed, origin: 'own' as const })),
  ];
  return {
    listed: listed.sort((a, b) => Date.parse(a.addedAt ?? '') - Date.parse(b.addedAt ?? '')),
    suggestions: sources
      .filter((s) => s.addedAt === null)
      .sort((a, b) => Number(b.suggestionReason !== null) - Number(a.suggestionReason !== null)),
  };
};

/** What Add feed says once a feed is saved: how much of it Touchline can use. */
export const savedFeedMessage = (name: string, check: FeedCheck): string => {
  const tagged = check.stories.length;
  if (tagged === 0) {
    return `Saved ${name}, but none of its recent stories name a club in the catalog yet.`;
  }
  const recent = tagged + check.skipped.untagged;
  return `Saved ${name}. ${recent} recent ${recent === 1 ? 'story' : 'stories'}, ${tagged} about clubs and leagues in the catalog.`;
};

// Add feed's stars start empty: the user picks a rating rather than accepting one.
const NO_RATING = 0;

/** Add feed's types: the source kinds, then Other for a feed that's none of them (saved without one). */
export const FEED_TYPES = [...SOURCE_KINDS, 'Other'] as const;

/**
 * News sources: the list five at a time (catalog sources and the user's own feeds), switches,
 * ratings, remove, suggestions, and Add feed, which checks a feed before saving it.
 */
export const useNewsSources = () => {
  const isAdmin = useRole() === 'admin';
  const query = useQuery({
    queryKey: newsSourcesKeys.all,
    queryFn: newsSourcesService.getSources,
  });
  const ownQuery = useQuery({
    queryKey: customFeedsKeys.all,
    queryFn: customFeedsService.list,
  });
  const queryClient = useQueryClient();
  const patch = usePatchRow<NewsSource, NewsSourcePatch>(
    newsSourcesKeys.all,
    newsSourcesService.update,
  );
  const patchOwn = usePatchRow<CustomFeed, CustomFeedPatch>(
    customFeedsKeys.all,
    customFeedsService.update,
  );
  const refetchOwn = () => queryClient.invalidateQueries({ queryKey: customFeedsKeys.all });
  const removeOwn = useMutation({
    mutationFn: customFeedsService.remove,
    onSettled: refetchOwn,
  });
  // Check first, and save only a feed read-feed could read.
  const addOwn = useMutation({
    mutationFn: async (
      feed: Pick<CustomFeed, 'url' | 'name' | 'kind' | 'rating'> & { host: string },
    ) => {
      const check = await customFeedsService.check(feed.url);
      const saved = await customFeedsService.add({
        url: feed.url,
        name: feed.name || check.title || feed.host,
        kind: feed.kind,
        rating: feed.rating,
      });
      return savedFeedMessage(saved.name, check);
    },
    onSettled: refetchOwn,
  });
  const coverTags = useCoverTags();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  // '' until the user picks one, like the stars.
  const [kind, setKind] = useState<(typeof FEED_TYPES)[number] | ''>('');
  const [rating, setRating] = useState(NO_RATING);
  const [error, setError] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [kindError, setKindError] = useState<string | null>(null);

  const sources = query.data ?? [];
  const ownFeeds = ownQuery.data ?? [];
  const { listed, suggestions } = buildNewsSources(sources, ownFeeds);
  const pager = usePager('sources', listed);

  /** Saves a catalog source's change, then confirms it with `done`. */
  const change = (source: NewsSource, changes: Partial<NewsSourcePatch>, done: string) =>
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
      {
        onSuccess: () => toast.success(done),
        // The feed and rumors filter and rate by this list: refetch them when next shown.
        onSettled: () => void queryClient.invalidateQueries({ refetchType: 'none' }),
      },
    );

  /** Saves a change to one of the user's own feeds, then confirms it with `done`. */
  const changeOwn = (feed: CustomFeed, changes: CustomFeedPatch, done: string) =>
    patchOwn.mutate({ id: feed.id, patch: changes }, { onSuccess: () => toast.success(done) });

  const labelOf = (source: ListedSource) =>
    source.origin === 'own' ? source.name : sourceLabel(source);

  // A new source goes to the end of the list, so show the last page.
  const showNewest = () => pager.setPage(Math.floor(listed.length / PER_PAGE));

  // An unlisted source carries the catalog's default rating, so it's added at that.
  const add = (source: NewsSource, done = `Added ${sourceLabel(source)}`) => {
    change(source, { addedAt: new Date().toISOString(), enabled: true }, done);
    showNewest();
  };

  const clearForm = () => {
    setUrl('');
    setName('');
    setKind('');
    setRating(NO_RATING);
    setRatingError(null);
    setKindError(null);
  };

  const submit = () => {
    if (addOwn.isPending) return;
    setRatingError(null);
    setKindError(null);
    const fail = (text: string) => setError(text);
    const link = parseHttpUrl(url);
    if (!link) return fail('Enter a feed URL that starts with http:// or https://.');
    const inCatalog = sources.find((s) => s.url === link.url);
    if (inCatalog?.addedAt) return fail(`${sourceLabel(inCatalog)} is already in your sources.`);
    const mine = ownFeeds.find((f) => f.url === link.url);
    if (mine) return fail(`${mine.name} is already in your sources.`);
    if (inCatalog) {
      // A suggestion or a removed source: switch on the catalog's row rather than a copy of it.
      add(
        inCatalog,
        `${sourceLabel(inCatalog)} is already in the catalog, so it’s been added from there.`,
      );
      clearForm();
      return setError(null);
    }
    setError(null);
    // Only a new feed needs a type and stars: a catalog source above keeps the catalog's.
    if (kind === '') setKindError('Pick a type for the feed.');
    if (rating === NO_RATING) setRatingError('Pick a star rating for the feed.');
    if (kind === '' || rating === NO_RATING) return;
    addOwn.mutate(
      {
        url: link.url,
        name: name.trim(),
        kind: kind === 'Other' ? null : kind,
        rating,
        host: link.host,
      },
      {
        onSuccess: (message) => {
          clearForm();
          toast.success(message);
          showNewest();
        },
        // The URL stays so it can be fixed.
        onError: (failure) => fail(failure.message),
      },
    );
  };

  const toRow = (source: ListedSource): SourceRow =>
    source.origin === 'own'
      ? {
          ...source,
          label: source.name,
          kindLabel: source.kind ?? 'Other',
          activity: source.enabled ? '' : 'Paused',
          tags: [],
          removable: true,
        }
      : {
          ...source,
          label: sourceLabel(source),
          kindLabel: source.kind ?? 'Other',
          activity: sourceActivity(source),
          tags: coverTags(source.covers),
          removable: isAdmin,
        };

  const failed = query.isError || ownQuery.isError;
  const loading = query.isPending || ownQuery.isPending;

  return {
    status: failed ? 'error' : loading ? 'loading' : 'ready',
    retry: () => {
      void query.refetch();
      void ownQuery.refetch();
    },
    pagination: pager.pagination,
    setPage: pager.setPage,
    sources: pager.rows.map(toRow),
    suggestions,
    setEnabled: (source: ListedSource, enabled: boolean) => {
      const done = `${labelOf(source)} turned ${enabled ? 'on' : 'off'}`;
      return source.origin === 'own'
        ? changeOwn(source, { enabled }, done)
        : change(source, { enabled }, done);
    },
    setRating: (source: ListedSource, value: number) => {
      const done = `Rated ${labelOf(source)} ${value} ${value === 1 ? 'star' : 'stars'}`;
      return source.origin === 'own'
        ? changeOwn(source, { rating: value }, done)
        : change(source, { rating: value }, done);
    },
    /** Deletes one of the user's own feeds, or takes a catalog source off the admin's list. */
    remove: (source: ListedSource) => {
      const done = `Removed ${labelOf(source)}`;
      return source.origin === 'own'
        ? removeOwn.mutate(source.id, { onSuccess: () => toast.success(done) })
        : change(source, { addedAt: null }, done);
    },
    add,
    /** The Add feed form: a feed's URL, an optional name, its type and its stars. */
    addFeed: {
      url,
      setUrl: (value: string) => {
        setUrl(value);
        setError(null);
      },
      name,
      setName,
      /** The feed's type, one of FEED_TYPES: '' until the user picks one. */
      kind,
      /** Takes a select's value: one of FEED_TYPES, else none. */
      setKind: (value: string) => {
        setKind(FEED_TYPES.find((t) => t === value) ?? '');
        setKindError(null);
      },
      /** 0 until the user picks stars. */
      rating,
      setRating: (value: number) => {
        setRating(value);
        setRatingError(null);
      },
      submit,
      isChecking: addOwn.isPending,
      /** For the polite live region while the feed is checked. What was saved shows as a toast. */
      status: addOwn.isPending ? 'Checking…' : '',
      /** Why the URL was refused or the feed couldn't be read, or null. */
      error,
      /** Asks for a type when a new feed is added without one, or null. */
      kindError,
      /** Asks for stars when a new feed is added without any, or null. */
      ratingError,
    },
  } as const;
};

/** Everything the News sources section needs, as returned by `useNewsSources`. */
export type NewsSourcesState = ReturnType<typeof useNewsSources>;
