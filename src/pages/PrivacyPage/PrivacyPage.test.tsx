import { render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Deep import so the test can be signed out: on mocks the user is always signed in.
import { authService } from '@/features/auth/services/authService';
import { routes } from '@/routes';
import { createTestQueryClient } from '@/test/renderWithProviders';
import { PRIVACY_POLICY } from './privacyPolicy';

const visit = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

describe('PrivacyPage', () => {
  beforeEach(() => {
    vi.spyOn(authService, 'subscribe').mockImplementation((listener) => {
      listener({ status: 'signed-out', userId: null });
      return () => undefined;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens signed out, marked as a placeholder until the real text is in', () => {
    const router = visit('/privacy');
    expect(router.state.location.pathname).toBe('/privacy');
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Placeholder text.');
    expect(screen.getByText(PRIVACY_POLICY.paragraphs[0] ?? '')).toBeInTheDocument();
  });

  it('while a signed-in page sends a signed-out visitor to sign in', () => {
    const router = visit('/settings');
    expect(router.state.location.pathname).toBe('/sign-in');
  });
});
