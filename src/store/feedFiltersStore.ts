import { create } from 'zustand';
import type { FeedFilter } from '@/features/feed';

interface FeedFiltersState {
  /** Which story type the Home feed shows. */
  type: FeedFilter;
  setType: (type: FeedFilter) => void;
}

/** Client-only state for the Home feed filters. */
export const useFeedFiltersStore = create<FeedFiltersState>()((set) => ({
  type: 'all',
  setType: (type) => set({ type }),
}));
