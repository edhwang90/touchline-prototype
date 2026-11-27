import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Deep imports so the test can stand in for Supabase auth and Turnstile.
import { authService } from '@/features/auth/services/authService';
import type { TurnstileOptions } from '@/features/auth/services/turnstileService';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SignInPage } from './SignInPage';

// Mocks off: the real sign-in path, with a Turnstile site key.
vi.mock('@/config/env', () => ({
  env: {
    supabaseUrl: 'http://localhost:54321',
    supabaseAnonKey: 'test-anon-key',
    useMocks: false,
    turnstileSiteKey: 'test-site-key',
  },
}));

// Stands in for the Supabase client, so the test sees exactly what sign-in sends it.
const signInWithOtp = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { signInWithOtp } } }));

/** Opens Sign in and switches to the admin's form, where the check lives. */
const renderAdminForm = async () => {
  renderWithProviders(<SignInPage />, { route: '/sign-in' });
  // Continue as guest needs no check, so the widget waits for the admin's form.
  expect(window.turnstile?.render).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Admin sign in' }));
};

describe('SignInPage with Turnstile', () => {
  let options: TurnstileOptions | undefined;

  beforeEach(() => {
    options = undefined;
    window.turnstile = {
      render: vi.fn((_container: HTMLElement, opts: TurnstileOptions) => {
        options = opts;
        return 'widget-1';
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    vi.spyOn(authService, 'subscribe').mockImplementation((listener) => {
      listener({ status: 'signed-out', userId: null });
      return () => undefined;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete window.turnstile;
  });

  it('waits for the check, then signs in with its token and asks for a new one', async () => {
    signInWithOtp.mockResolvedValue({ data: { user: null, session: null }, error: null });
    await renderAdminForm();
    await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com');
    const submit = screen.getByRole('button', { name: 'Email me a link' });
    expect(submit).toBeDisabled();

    expect(window.turnstile?.render).toHaveBeenCalledOnce();
    expect(options?.sitekey).toBe('test-site-key');
    act(() => options?.callback('turnstile-token'));
    expect(submit).toBeEnabled();
    await userEvent.click(submit);

    // Only the admin signs in by email, so no new account is made.
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'admin@example.com',
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin,
        captchaToken: 'turnstile-token',
      },
    });
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(window.turnstile?.reset).toHaveBeenCalledWith('widget-1');
  });

  it('turns sending off again when the token expires', async () => {
    await renderAdminForm();
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    act(() => options?.callback('turnstile-token'));
    const submit = screen.getByRole('button', { name: 'Email me a link' });
    expect(submit).toBeEnabled();
    act(() => options?.['expired-callback']());
    expect(submit).toBeDisabled();
  });

  it('says only the admin signs in with email when the address has no account', async () => {
    signInWithOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { code: 'otp_disabled', message: 'Signups not allowed for otp' },
    });
    await renderAdminForm();
    await userEvent.type(screen.getByLabelText('Email'), 'stranger@example.com');
    act(() => options?.callback('turnstile-token'));
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t send the link: Only the admin signs in with email.',
    );
  });
});
