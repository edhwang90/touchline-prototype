import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { authService } from '../services/authService';
import { useTurnstile } from './useTurnstile';

/**
 * The sign-in form: the email typed, the Turnstile check, sending the magic link, and where that
 * stands. A new email signs up as a guest.
 */
export const useSignIn = () => {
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
