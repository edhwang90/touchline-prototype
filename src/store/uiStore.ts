import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** The Appearance setting: follow the OS, or force light or dark. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** Which matches the live panel lists. */
export type LiveTab = 'following' | 'all';

interface UiState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  followModalOpen: boolean;
  setFollowModalOpen: (open: boolean) => void;
  liveTab: LiveTab;
  setLiveTab: (tab: LiveTab) => void;
}

/**
 * App-wide UI state. Only the theme is kept in this browser between visits.
 * When Settings saves to Supabase, the saved theme becomes the source of truth.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      followModalOpen: false,
      setFollowModalOpen: (followModalOpen) => set({ followModalOpen }),
      liveTab: 'following',
      setLiveTab: (liveTab) => set({ liveTab }),
    }),
    { name: 'touchline-ui', partialize: (state) => ({ theme: state.theme }) },
  ),
);
