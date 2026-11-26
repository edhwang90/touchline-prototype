import { create } from 'zustand';

interface RumoursState {
  /** The club picked in the tracker's chips, or null for every followed club. */
  club: string | null;
  /** The thread open on the right, or null for the first one listed. */
  selectedId: string | null;
  /** Whether Show more has listed every thread. */
  showAll: boolean;
  setClub: (club: string | null) => void;
  selectThread: (id: string) => void;
  toggleShowAll: () => void;
}

/** Client-only state for the Rumour tracker. */
export const useRumoursStore = create<RumoursState>()((set) => ({
  club: null,
  selectedId: null,
  showAll: false,
  setClub: (club) => set({ club }),
  selectThread: (selectedId) => set({ selectedId }),
  toggleShowAll: () => set((state) => ({ showAll: !state.showAll })),
}));
