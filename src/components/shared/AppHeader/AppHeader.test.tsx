import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AppHeader } from './AppHeader';

const UPDATED = 'Last updated 07:45 am, in 15 minute intervals';

describe('AppHeader', () => {
  it('links to every page', () => {
    renderWithProviders(<AppHeader updated={UPDATED} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    // The Rumor tracker link is commented out in AppHeader for now. Uncomment this with it, and
    // drop the check below.
    // expect(screen.getByRole('link', { name: 'Rumor tracker' })).toHaveAttribute('href', '/rumors');
    expect(screen.queryByRole('link', { name: 'Rumor tracker' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('links to Administration for the admin only', () => {
    const { unmount } = renderWithProviders(<AppHeader updated={UPDATED} />);
    expect(screen.queryByRole('link', { name: 'Administration' })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<AppHeader updated={UPDATED} isAdmin />);
    expect(screen.getByRole('link', { name: 'Administration' })).toHaveAttribute(
      'href',
      '/administration',
    );
  });

  it('shows when the news last updated, and no theme toggle', () => {
    renderWithProviders(<AppHeader updated={UPDATED} />);
    expect(screen.getByText(UPDATED)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('marks the current page', () => {
    renderWithProviders(<AppHeader updated={UPDATED} />, { route: '/settings' });
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });
});
