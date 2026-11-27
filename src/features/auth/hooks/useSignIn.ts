import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { authService } from '../services/authService';

/** The sign-in form: the email typed, sending the magic link, and where that stands. */
export const useSignIn = () => {
  const [email, setEmail] = useState('');
  const mutation = useMutation({ mutationFn: authService.sendMagicLink });

  return {
    email,
    setEmail,
    status: mutation.isPending
      ? 'sending'
      : mutation.isSuccess
        ? 'sent'
        : mutation.isError
          ? 'error'
          : 'idle',
    error: mutation.error?.message ?? null,
    /** The address the link went to, once sent. */
    sentTo: mutation.isSuccess ? mutation.variables : null,
    submit: () => mutation.mutate(email.trim()),
    /** Back to the form, e.g. to fix a typo in the address. */
    reset: () => mutation.reset(),
  } as const;
};
