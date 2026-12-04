import { useQuery } from '@tanstack/react-query';
import {
  CREATOR_PLATFORMS,
  newsSourcesKeys,
  newsSourcesService,
  PLATFORM,
  SOURCE_KINDS,
} from '@/features/settings';
import { useFeedFiltersStore } from '@/store';
import { useOwnReads } from './useFeed';

/** One source in the Advanced filters' list, by the name its stories carry. */
export interface SourceOption {
  name: string;
  checked: boolean;
}

/** One type of source in the Advanced filters' list, under its heading. */
export interface SourceGroup {
  /** The type as a heading: "Newspapers", "Podcasts", "Other"… */
  label: string;
  /** A to Z, each once by name. */
  sources: SourceOption[];
}

/** The Advanced filters' source list, as returned by `useSourceFilter`. */
export interface SourceFilterState {
  /** Every source feeding Home, by type: news sources and own feeds by kind, creators by platform, then Other. */
  groups: SourceGroup[];
  status: 'loading' | 'error' | 'ready';
  /** Every source is ticked: the feed shows them all. */
  allChecked: boolean;
  /** Some sources are ticked and some aren't. */
  someChecked: boolean;
  toggle: (name: string) => void;
  /** Double-click: ticks only this source and unticks the rest. */
  solo: (name: string) => void;
  /** Unticks every source when all are ticked, and otherwise ticks them all. */
  toggleAll: () => void;
}

// Each kind of news source as its group's heading.
const KIND_HEADINGS = {
  Club: 'Clubs',
  League: 'Leagues',
  Newspaper: 'Newspapers',
  Blog: 'Blogs',
  Aggregator: 'Aggregators',
  Agency: 'Agencies',
} as const satisfies Record<(typeof SOURCE_KINDS)[number], string>;

/**
 * The sources Home's stories come from, grouped by type and ticked unless the user left them out:
 * the news sources they list and have on, their own feeds and their followed creators. Sources
 * sharing a name are one entry, ticked together even across types, as stories show only the name.
 */
export const useSourceFilter = (): SourceFilterState => {
  const listed = useQuery({
    queryKey: newsSourcesKeys.all,
    queryFn: newsSourcesService.getSources,
  });
  const reads = useOwnReads();
  const excluded = useFeedFiltersStore((state) => state.excludedSources);
  const toggle = useFeedFiltersStore((state) => state.toggleSource);
  const setExcluded = useFeedFiltersStore((state) => state.setExcludedSources);

  // The news sources they list and have on, and their own feeds: both have a kind.
  const sources = [
    ...(listed.data ?? []).filter((s) => s.addedAt && s.enabled),
    ...reads.flatMap((r) => (r.platform === null ? [r] : [])),
  ];
  // In this order, each with its sources' names.
  const types = [
    ...SOURCE_KINDS.map((kind) => ({
      label: KIND_HEADINGS[kind],
      names: sources.filter((s) => s.kind === kind).map((s) => s.name),
    })),
    ...CREATOR_PLATFORMS.map((platform) => ({
      label: PLATFORM[platform].tab,
      names: reads.filter((r) => r.platform === platform).map((r) => r.name),
    })),
    // Catalog sources nobody has classified, and own feeds saved before feeds had a type.
    { label: 'Other', names: sources.filter((s) => s.kind === null).map((s) => s.name) },
  ];
  const names = [...new Set(types.flatMap((type) => type.names))];
  const checked = names.filter((name) => !excluded.includes(name));

  return {
    groups: types.flatMap(({ label, names }) =>
      names.length === 0
        ? []
        : [
            {
              label,
              sources: [...new Set(names)]
                .toSorted((a, b) => a.localeCompare(b))
                .map((name) => ({ name, checked: !excluded.includes(name) })),
            },
          ],
    ),
    status: listed.isError ? 'error' : listed.isPending ? 'loading' : 'ready',
    allChecked: checked.length === names.length,
    someChecked: checked.length > 0 && checked.length < names.length,
    toggle,
    solo: (name) => setExcluded(names.filter((n) => n !== name)),
    toggleAll: () => setExcluded(checked.length === names.length ? names : []),
  };
};
