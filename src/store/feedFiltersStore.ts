import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FeedFilter } from '@/features/feed';

interface FeedFiltersState {
  /** Which story type the Home feed shows. */
  type: FeedFilter;
  /**
   * Followed clubs and leagues hidden from the Home feed by the Following rail, by name. The rest
   * show, so a new follow shows straight away.
   */
  hidden: string[];
  setType: (type: FeedFilter) => void;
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
      hidden: [],
      setType: (type) => set({ type }),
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
