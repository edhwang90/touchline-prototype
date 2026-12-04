import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FeedFilter, FeedSort } from '@/features/feed';

interface FeedFiltersState {
  /** Which story type the Home feed shows. */
  type: FeedFilter;
  /** Whether the Home feed shows the newest or the oldest stories first. */
  sort: FeedSort;
  /** The Advanced filters search, as typed: text a story's headline, source, club or league holds. */
  search: string;
  /** The Advanced filters date range's first day, as the date input gives it (YYYY-MM-DD), or ''. */
  from: string;
  /** The date range's last day, included, as the date input gives it, or ''. */
  to: string;
  /** Source names unticked in the Advanced filters, whose stories don't show. Empty shows all. */
  excludedSources: string[];
  /** Whether Home's Advanced filters panel is open. */
  advancedOpen: boolean;
  /**
   * Followed clubs and leagues hidden from the Home feed by the Following rail, by name. The rest
   * show, so a new follow shows straight away.
   */
  hidden: string[];
  setType: (type: FeedFilter) => void;
  setSort: (sort: FeedSort) => void;
  setSearch: (search: string) => void;
  setFrom: (from: string) => void;
  setTo: (to: string) => void;
  /** Unticks a ticked source, or ticks an unticked one. */
  toggleSource: (name: string) => void;
  setExcludedSources: (names: string[]) => void;
  setAdvancedOpen: (open: boolean) => void;
  /**
   * Clears the type and the Advanced filters, so the feed shows everything again. The sort and what
   * the Following rail hides stay as they are.
   */
  clearFilters: () => void;
  /** Hides a shown club or league, or shows a hidden one. */
  toggleHidden: (name: string) => void;
  setHidden: (hidden: string[]) => void;
}

/**
 * Client-only state for the Home feed filters. What the rail hides is remembered in this browser,
 * like Appearance in uiStore.
 */
export const useFeedFiltersStore = create<FeedFiltersState>()(
  persist(
    (set) => ({
      type: 'all',
      sort: 'newest',
      search: '',
      from: '',
      to: '',
      excludedSources: [],
      advancedOpen: false,
      hidden: [],
      setType: (type) => set({ type }),
      setSort: (sort) => set({ sort }),
      setSearch: (search) => set({ search }),
      setFrom: (from) => set({ from }),
      setTo: (to) => set({ to }),
      toggleSource: (name) =>
        set((state) => ({
          excludedSources: state.excludedSources.includes(name)
            ? state.excludedSources.filter((n) => n !== name)
            : [...state.excludedSources, name],
        })),
      setExcludedSources: (excludedSources) => set({ excludedSources }),
      setAdvancedOpen: (advancedOpen) => set({ advancedOpen }),
      clearFilters: () => set({ type: 'all', search: '', from: '', to: '', excludedSources: [] }),
      toggleHidden: (name) =>
        set((state) => ({
          hidden: state.hidden.includes(name)
            ? state.hidden.filter((n) => n !== name)
            : [...state.hidden, name],
        })),
      setHidden: (hidden) => set({ hidden }),
    }),
    {
      name: 'touchline-feed-filters',
      partialize: ({ hidden }) => ({ hidden }),
    },
  ),
);
