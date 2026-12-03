import { create } from 'zustand';
import type { Discovery } from '@/features/settings';

/** A typed-DELETE confirmation: which one is open, and what has been typed in it. */
export interface DeleteConfirm {
  action: 'delete-account';
  typed: string;
}

/** A Settings list that pages: five rows at a time, and search results seven. */
export type SettingsList = 'clubs' | 'competitions' | 'sources' | 'creators' | 'search';

const NO_DISCOVERY: Discovery = { query: '', submitted: null, platform: 'all', club: null };

interface SettingsState {
  /** The 0-based page each list is on. Lists clamp it when they shrink. */
  pages: Record<SettingsList, number>;
  setPage: (list: SettingsList, page: number) => void;
  discovery: Discovery;
  /** Whether the people search modal is open. Closing it keeps the search. */
  discoveryOpen: boolean;
  setDiscoveryOpen: (open: boolean) => void;
  setDiscovery: (patch: Partial<Discovery>) => void;
  /** Clears the search box, its results and its filters. */
  clearDiscovery: () => void;
  /** The open typed-DELETE confirmation, or null while none is. Never persisted. */
  deleteConfirm: DeleteConfirm | null;
  setDeleteConfirm: (confirm: DeleteConfirm | null) => void;
}

/**
 * Client-only state for the Settings page: pager pages, people search, and the typed-DELETE
 * confirmation.
 */
export const useSettingsStore = create<SettingsState>()((set) => ({
  pages: { clubs: 0, competitions: 0, sources: 0, creators: 0, search: 0 },
  setPage: (list, page) => set((state) => ({ pages: { ...state.pages, [list]: page } })),
  discovery: NO_DISCOVERY,
  discoveryOpen: false,
  setDiscoveryOpen: (discoveryOpen) => set({ discoveryOpen }),
  setDiscovery: (patch) =>
    set((state) => ({
      discovery: { ...state.discovery, ...patch },
      // Typing keeps the results' page. A new search or filter starts on the first.
      pages: Object.keys(patch).every((key) => key === 'query')
        ? state.pages
        : { ...state.pages, search: 0 },
    })),
  clearDiscovery: () =>
    set((state) => ({ discovery: NO_DISCOVERY, pages: { ...state.pages, search: 0 } })),
  deleteConfirm: null,
  setDeleteConfirm: (deleteConfirm) => set({ deleteConfirm }),
}));
