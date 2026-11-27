// Cloudflare Turnstile, loaded by script tag (no npm package) and rendered explicitly.
// Supabase Auth checks the token it hands out (CAPTCHA protection in the Supabase project).

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** The options of `turnstile.render` that Touchline uses. */
export interface TurnstileOptions {
  sitekey: string;
  theme: 'auto' | 'light' | 'dark';
  size: 'normal' | 'flexible' | 'compact';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

/** The part of the `window.turnstile` API that Touchline uses. */
export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

/** Loads the Turnstile script once, and the widget API with it. */
export const turnstileService = {
  /** Resolves with `window.turnstile`, adding the script tag the first time. */
  load(): Promise<TurnstileApi> {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    loading ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () =>
        window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile is missing'));
      script.onerror = () => {
        // Lets a later visit try again.
        loading = null;
        script.remove();
        reject(new Error('Couldn’t load Turnstile'));
      };
      document.head.append(script);
    });
    return loading;
  },
};
