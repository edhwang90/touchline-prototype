import { useEffect } from 'react';
import { useUiStore } from '@/store';
import { useMediaQuery } from './useMediaQuery';

/** Sets `<html data-theme>` from the theme preference. "System" follows the OS. */
export const useApplyTheme = (): void => {
  const preference = useUiStore((state) => state.theme);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolved = preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);
};
