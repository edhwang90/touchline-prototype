import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('links to every page', () => {
    renderWithProviders(<AppHeader />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute(
      'href',
      '/rumours',
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('switches between light and dark', async () => {
    useUiStore.setState({ theme: 'system' });
    renderWithProviders(<AppHeader />);
    const toggle = screen.getByRole('button', { name: 'Dark theme' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(toggle);
    expect(useUiStore.getState().theme).toBe('dark');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(toggle);
    expect(useUiStore.getState().theme).toBe('light');
  });

  it('marks the current page', () => {
    renderWithProviders(<AppHeader />, { route: '/rumours' });
    expect(screen.getByRole('link', { name: 'Rumour tracker' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });
});
