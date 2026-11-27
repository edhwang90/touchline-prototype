import { create } from 'zustand';
import type { Discovery, ProviderDraft } from '@/features/settings';

/** A typed-DELETE confirmation: which one is open, and what has been typed in it. */
export interface DeleteConfirm {
  action: 'clear-users' | 'delete-account';
  typed: string;
}

/** A Settings list that pages five at a time. */
export type SettingsList = 'following' | 'sources' | 'creators';

const NO_DISCOVERY: Discovery = { query: '', searched: false, platform: 'all', club: null };

interface SettingsState {
  /** The 0-based page each list is on. Lists clamp it when they shrink. */
  pages: Record<SettingsList, number>;
  setPage: (list: SettingsList, page: number) => void;
  discovery: Discovery;
  setDiscovery: (patch: Partial<Discovery>) => void;
  /** Clears the search box, its results and its filters. */
  clearDiscovery: () => void;
  /** The scores provider form, or null while it's closed. Never persisted. */
  providerDraft: ProviderDraft | null;
  setProviderDraft: (draft: ProviderDraft | null) => void;
  /** The open typed-DELETE confirmation, or null while none is. Never persisted. */
  deleteConfirm: DeleteConfirm | null;
  setDeleteConfirm: (confirm: DeleteConfirm | null) => void;
}

/**
 * Client-only state for the Settings page: pager pages, people search, the provider form, and
 * the typed-DELETE confirmations.
 */
export const useSettingsStore = create<SettingsState>()((set) => ({
  pages: { following: 0, sources: 0, creators: 0 },
  setPage: (list, page) => set((state) => ({ pages: { ...state.pages, [list]: page } })),
  discovery: NO_DISCOVERY,
  setDiscovery: (patch) => set((state) => ({ discovery: { ...state.discovery, ...patch } })),
  clearDiscovery: () => set({ discovery: NO_DISCOVERY }),
  providerDraft: null,
  setProviderDraft: (providerDraft) => set({ providerDraft }),
  deleteConfirm: null,
  setDeleteConfirm: (deleteConfirm) => set({ deleteConfirm }),
}));
