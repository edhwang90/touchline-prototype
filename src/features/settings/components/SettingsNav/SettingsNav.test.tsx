import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SettingsNav } from './SettingsNav';

describe('SettingsNav', () => {
  it('links to every section and marks Following when no section is picked', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings' });
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['#following', '#sources', '#people', '#appearance', '#server']);
    expect(within(nav).getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('marks the section in the URL', () => {
    renderWithProviders(<SettingsNav />, { route: '/settings#people' });
    expect(screen.getByRole('link', { name: 'Journalists & creators' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.getByRole('link', { name: 'Following' })).not.toHaveAttribute('aria-current');
  });
});
