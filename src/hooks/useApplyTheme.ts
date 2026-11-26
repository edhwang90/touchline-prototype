import { useEffect } from 'react';
import { useUiStore } from '@/store';
import { useMediaQuery } from './useMediaQuery';

/** The theme on screen: the preference, or the OS theme when the preference is "System". */
export const useResolvedTheme = (): 'light' | 'dark' => {
  const preference = useUiStore((state) => state.theme);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  return preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;
};

/** Sets `<html data-theme>` from the theme preference. "System" follows the OS. */
export const useApplyTheme = (): void => {
  const resolved = useResolvedTheme();

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);
};
