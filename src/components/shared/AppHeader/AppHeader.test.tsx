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
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute(
      'href',
      '/rumours',
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('shows when the news last updated, and no theme toggle', () => {
    renderWithProviders(<AppHeader updated={UPDATED} />);
    expect(screen.getByText(UPDATED)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('marks the current page', () => {
    renderWithProviders(<AppHeader updated={UPDATED} />, { route: '/rumours' });
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });
});
