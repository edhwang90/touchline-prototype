import { create } from 'zustand';

interface RumoursState {
  /** The club picked in the tracker's chips, or null for every followed club. */
  club: string | null;
  /** The thread open on the right, or null for the first one listed. */
  selectedId: string | null;
  /** Clubs whose full thread list is shown (Show more). */
  expandedClubs: string[];
  setClub: (club: string | null) => void;
  selectThread: (id: string) => void;
  toggleExpanded: (club: string) => void;
}

/** Client-only state for the Rumour tracker. */
export const useRumoursStore = create<RumoursState>()((set) => ({
  club: null,
  selectedId: null,
  expandedClubs: [],
  setClub: (club) => set({ club }),
  selectThread: (selectedId) => set({ selectedId }),
  toggleExpanded: (club) =>
    set((state) => ({
      expandedClubs: state.expandedClubs.includes(club)
        ? state.expandedClubs.filter((c) => c !== club)
        : [...state.expandedClubs, club],
    })),
}));
