import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SettingsNav } from './SettingsNav';

describe('SettingsNav', () => {
  it('links to every section and marks Following when no section is picked', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings' });
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    // #people (Journalists & creators) is hidden for now, with its section.
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['#following', '#sources', '#appearance', '#account']);
    expect(within(nav).getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('marks Following when the URL names no section, like the old #server', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings#server' });
    expect(screen.getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.queryByRole('link', { name: 'Server & data' })).not.toBeInTheDocument();
  });

  it('links to the privacy policy', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings' });
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });

  it('marks the section in the URL', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings#appearance' });
    expect(screen.getByRole('link', { name: 'Appearance' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.getByRole('link', { name: 'Following' })).not.toHaveAttribute('aria-current');
  });
});
