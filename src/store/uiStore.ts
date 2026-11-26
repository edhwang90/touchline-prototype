import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** The Appearance setting: follow the OS, or force light or dark. */
export type ThemePreference = 'system' | 'light' | 'dark';

interface UiState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

/**
 * App-wide UI preferences, kept in this browser.
 * When Settings saves to Supabase, the saved value becomes the source of truth.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'touchline-ui' },
  ),
);
