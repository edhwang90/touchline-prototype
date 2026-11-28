import { create } from 'zustand';
import type { Discovery } from '@/features/settings';

/** A typed-DELETE confirmation: which one is open, and what has been typed in it. */
export interface DeleteConfirm {
  action: 'delete-account';
  typed: string;
}

/** A list that pages five at a time: the Settings lists, and Administration's written feedback. */
export type SettingsList = 'following' | 'sources' | 'creators' | 'feedback';

const NO_DISCOVERY: Discovery = { query: '', searched: false, platform: 'all', club: null };

interface SettingsState {
  /** The 0-based page each list is on. Lists clamp it when they shrink. */
  pages: Record<SettingsList, number>;
  setPage: (list: SettingsList, page: number) => void;
  discovery: Discovery;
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
  pages: { following: 0, sources: 0, creators: 0, feedback: 0 },
  setPage: (list, page) => set((state) => ({ pages: { ...state.pages, [list]: page } })),
  discovery: NO_DISCOVERY,
  setDiscovery: (patch) => set((state) => ({ discovery: { ...state.discovery, ...patch } })),
  clearDiscovery: () => set({ discovery: NO_DISCOVERY }),
  deleteConfirm: null,
  setDeleteConfirm: (deleteConfirm) => set({ deleteConfirm }),
}));
