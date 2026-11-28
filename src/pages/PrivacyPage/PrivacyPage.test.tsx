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

  it('opens signed out and shows the whole policy', () => {
    const router = visit('/privacy');
    expect(router.state.location.pathname).toBe('/privacy');
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(PRIVACY_POLICY.effectiveDate, { exact: false })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(
      PRIVACY_POLICY.sections.map((s) => s.heading),
    );
    expect(screen.getAllByRole('list')).toHaveLength(3);
    expect(screen.getByRole('link', { name: PRIVACY_POLICY.contactEmail })).toHaveAttribute(
      'href',
      `mailto:${PRIVACY_POLICY.contactEmail}`,
    );
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('while a signed-in page sends a signed-out visitor to sign in', () => {
    const router = visit('/settings');
    expect(router.state.location.pathname).toBe('/sign-in');
  });
});
