import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { authService } from '../services/authService';
import { useTurnstile } from './useTurnstile';

/**
 * The sign-in page: Continue as guest, or the admin's magic-link form, with the email typed, the
 * Turnstile check, sending the link, and where that stands.
 */
export const useSignIn = () => {
  const [view, setView] = useState<'guest' | 'admin'>('guest');
  const [guestError, setGuestError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const captcha = useTurnstile();
  const mutation = useMutation({
    mutationFn: authService.sendMagicLink,
    // Each token is good for one attempt.
    onSettled: captcha.reset,
  });
  const status = mutation.isPending
    ? 'sending'
    : mutation.isSuccess
      ? 'sent'
      : mutation.isError
        ? 'error'
        : 'idle';

  return {
    /** "guest" offers Continue as guest. "admin" is the magic-link form. */
    view,
    showAdmin: () => setView('admin'),
    showGuest: () => setView('guest'),
    /** Starts the guest session. Once it has, the page sends the guest Home. */
    continueAsGuest: () => {
      try {
        authService.continueAsGuest();
      } catch (error) {
        setGuestError(error instanceof Error ? error.message : String(error));
      }
    },
    /** Why Continue as guest failed, e.g. the browser blocks storage. */
    guestError,
    email,
    setEmail,
    status,
    error: mutation.error?.message ?? null,
    /** The address the link went to, once sent. */
    sentTo: mutation.isSuccess ? (mutation.variables?.email ?? null) : null,
    /** Where the Turnstile widget goes, or null on mocks, which have no check. */
    captcha: captcha.required ? { ref: captcha.ref, failed: captcha.failed } : null,
    /** Sending waits for the Turnstile check to pass. */
    canSubmit: status !== 'sending' && (!captcha.required || captcha.token !== null),
    submit: () => mutation.mutate({ email: email.trim(), captchaToken: captcha.token }),
    /** Back to the form, e.g. to fix a typo in the address. */
    reset: () => mutation.reset(),
  } as const;
};
