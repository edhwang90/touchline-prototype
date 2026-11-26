import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('links to every page', () => {
    renderWithProviders(<AppHeader />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute('href', '/rumours');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('marks the current page', () => {
    renderWithProviders(<AppHeader />, { route: '/rumours' });
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });
});
