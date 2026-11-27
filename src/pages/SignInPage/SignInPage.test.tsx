import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('SignInPage', () => {
  beforeEach(() => {
    vi.spyOn(authService, 'subscribe').mockImplementation((listener) => {
      listener({ status: 'signed-out', userId: null });
      return () => undefined;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('emails a magic link, then asks you to check your email', async () => {
    const send = vi.spyOn(authService, 'sendMagicLink').mockResolvedValue();
    renderPage();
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
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Use a different email' }));

    expect(
      screen.getByRole('heading', { name: 'Sign in or create an account' }),
    ).toBeInTheDocument();
  });

  it('says why the link could not be sent', async () => {
    vi.spyOn(authService, 'sendMagicLink').mockRejectedValue(new Error('Signups not allowed'));
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'stranger@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t send the link: Signups not allowed',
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
});
