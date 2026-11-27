import { useEffect, useState } from 'react';
import { env } from '@/config/env';
import { useUiStore } from '@/store';
import { turnstileService } from '../services/turnstileService';

/**
 * The Turnstile human check on the sign-in form. Off on mocks. Put `ref` on an empty element and
 * the widget renders into it; `token` is set once it passes, and is good for one sign-in attempt.
 */
export const useTurnstile = () => {
  const siteKey = env.useMocks ? null : env.turnstileSiteKey;
  const preference = useUiStore((state) => state.theme);
  const theme = preference === 'system' ? 'auto' : preference;
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [widgetId, setWidgetId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!siteKey || !element) return;
    let id: string | null = null;
    let active = true;
    turnstileService.load().then(
      (turnstile) => {
        if (!active) return;
        id = turnstile.render(element, {
          sitekey: siteKey,
          theme,
          size: 'flexible',
          callback: setToken,
          'expired-callback': () => setToken(null),
          'error-callback': () => setToken(null),
        });
        setWidgetId(id);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, element, theme]);

  return {
    /** False on mocks: there's no widget and no token. */
    required: siteKey !== null,
    ref: setElement,
    token,
    /** The script didn't load, so sign-in can't go ahead. */
    failed,
    /** Asks for a fresh token after one has been used. */
    reset: () => {
      setToken(null);
      if (widgetId) window.turnstile?.reset(widgetId);
    },
  } as const;
};
