import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
// Deep import so the test can stand in for Supabase auth.
import { authService } from '@/features/auth/services/authService';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SignInPage } from './SignInPage';

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/" element={<p>Home page</p>} />
    </Routes>,
    { route: '/sign-in' },
  );

const openAdminSignIn = () =>
  userEvent.click(screen.getByRole('button', { name: 'Admin sign in' }));

describe('SignInPage', () => {
  beforeEach(() => {
    // No Supabase session: a visitor, or a guest once Continue as guest starts one.
    vi.spyOn(authService, 'subscribe').mockImplementation((listener) => {
      const emit = () =>
        listener(
          guestSession.isActive()
            ? { status: 'guest', userId: null }
            : { status: 'signed-out', userId: null },
        );
      emit();
      return guestSession.subscribe(emit);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('continues as a guest, with no email, and leaves for Home', async () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Welcome to Touchline' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Continue as guest' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(guestSession.isActive()).toBe(true);
  });

  it('says why it couldn’t continue when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Continue as guest' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Couldn’t continue: This browser blocks site data',
    );
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('switches to the admin’s email form and back', async () => {
    renderPage();
    await openAdminSignIn();
    expect(screen.getByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Continue as guest instead' }));
    expect(screen.getByRole('heading', { name: 'Welcome to Touchline' })).toBeInTheDocument();
  });

  it('emails a magic link, then asks you to check your email', async () => {
    const send = vi.spyOn(authService, 'sendMagicLink').mockResolvedValue();
    renderPage();
    await openAdminSignIn();
    await userEvent.type(screen.getByLabelText('Email'), ' me@example.com ');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));

    // Mocks skip Turnstile, so there's no token.
    expect(send.mock.calls[0]?.[0]).toEqual({ email: 'me@example.com', captchaToken: null });
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('me@example.com')).toBeInTheDocument();
  });

  it('goes back to the form to use a different email', async () => {
    vi.spyOn(authService, 'sendMagicLink').mockResolvedValue();
    renderPage();
    await openAdminSignIn();
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Use a different email' }));

    expect(screen.getByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();
  });

  it('says why the link could not be sent', async () => {
    vi.spyOn(authService, 'sendMagicLink').mockRejectedValue(
      new Error('Only the admin signs in with email.'),
    );
    renderPage();
    await openAdminSignIn();
    await userEvent.type(screen.getByLabelText('Email'), 'stranger@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t send the link: Only the admin signs in with email.',
    );
  });

  it('links to the privacy policy', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });

  it('sends a signed-in user to Home', () => {
    vi.mocked(authService.subscribe).mockImplementation((listener) => {
      listener({ status: 'signed-in', userId: 'u1' });
      return () => undefined;
    });
    renderPage();
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('sends a guest to Home', () => {
    guestSession.start();
    renderPage();
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });
});
