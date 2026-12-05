import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** The Appearance setting: follow the OS, or force light or dark. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** The Appearance clock setting. */
export type ClockFormat = '24h' | '12h';

/** Which matches the live panel lists. */
export type LiveTab = 'following' | 'all';

interface UiState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  /** An IANA time zone, or null to use the device's. */
  timeZone: string | null;
  setTimeZone: (timeZone: string | null) => void;
  clock: ClockFormat;
  setClock: (clock: ClockFormat) => void;
  followModalOpen: boolean;
  setFollowModalOpen: (open: boolean) => void;
  /** The live panel's tab, or null until the user picks one (see `useLivePanel`). */
  liveTab: LiveTab | null;
  setLiveTab: (tab: LiveTab) => void;
}

/**
 * App-wide UI state. The Appearance settings (theme, time zone, clock) belong to this device,
 * so they are kept in this browser between visits.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      timeZone: null,
      setTimeZone: (timeZone) => set({ timeZone }),
      clock: '24h',
      setClock: (clock) => set({ clock }),
      followModalOpen: false,
      setFollowModalOpen: (followModalOpen) => set({ followModalOpen }),
      liveTab: null,
      setLiveTab: (liveTab) => set({ liveTab }),
    }),
    {
      name: 'touchline-ui',
      partialize: ({ theme, timeZone, clock }) => ({ theme, timeZone, clock }),
    },
  ),
);
