import { create } from 'zustand';

interface RumorsState {
  /** The club or league picked in the tracker's chips, or null for everything followed. */
  club: string | null;
  /** The thread open on the right, or null for the first one listed. */
  selectedId: string | null;
  /** Whether Show more has listed every thread. */
  showAll: boolean;
  setClub: (club: string | null) => void;
  selectThread: (id: string) => void;
  /** Opens a thread linked from elsewhere: every club's threads, and all of them if it's past the first. */
  openThread: (id: string, showAll: boolean) => void;
  toggleShowAll: () => void;
}

/** Client-only state for the Rumor tracker. */
export const useRumorsStore = create<RumorsState>()((set) => ({
  club: null,
  selectedId: null,
  showAll: false,
  setClub: (club) => set({ club }),
  selectThread: (selectedId) => set({ selectedId }),
  openThread: (selectedId, showAll) => set({ selectedId, club: null, showAll }),
  toggleShowAll: () => set((state) => ({ showAll: !state.showAll })),
}));
