import { useUiStore } from '@/store';
import { useResolvedTheme } from './useApplyTheme';

/**
 * Light/dark switch for the header. Flips whatever is on screen, so from "System" it picks the
 * opposite of the OS theme and saves that as the preference.
 */
export const useThemeToggle = () => {
  const theme = useResolvedTheme();
  const setTheme = useUiStore((state) => state.setTheme);
  return {
    isDark: theme === 'dark',
    toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
  };
};
