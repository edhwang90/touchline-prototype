import { create } from 'zustand';
import type { FeedFilter } from '@/features/feed';

interface FeedFiltersState {
  /** Which story type the Home feed shows. */
  type: FeedFilter;
  /** The club or league picked in the Following rail, or null for Everything. */
  scope: string | null;
  setType: (type: FeedFilter) => void;
  setScope: (scope: string | null) => void;
}

/** Client-only state for the Home feed filters. */
export const useFeedFiltersStore = create<FeedFiltersState>()((set) => ({
  type: 'all',
  scope: null,
  setType: (type) => set({ type }),
  setScope: (scope) => set({ scope }),
}));
