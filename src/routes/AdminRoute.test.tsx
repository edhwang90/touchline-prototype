import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AdminRoute } from './AdminRoute';

const renderAdministration = () =>
  renderWithProviders(
    <Routes>
      <Route path="/" element={<p>Home page</p>} />
      <Route element={<AdminRoute />}>
        <Route path="/administration" element={<p>Administration page</p>} />
      </Route>
    </Routes>,
    { route: '/administration' },
  );

describe('AdminRoute', () => {
  it('shows the admin the page', async () => {
    renderAdministration();
    expect(await screen.findByText('Administration page')).toBeInTheDocument();
  });

  it('sends a guest home', async () => {
    guestSession.start();
    renderAdministration();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Administration page')).not.toBeInTheDocument();
  });
});
