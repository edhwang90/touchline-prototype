import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SettingsNav } from './SettingsNav';

describe('SettingsNav', () => {
  it('links to every admin section and marks Following when no section is picked', () => {
    renderWithProviders(<SettingsNav role="admin" />, { route: '/settings' });
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '#following',
      '#sources',
      '#people',
      '#appearance',
      '#server',
      '#users',
      '#account',
    ]);
    expect(within(nav).getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('leaves Server & data and Users out for a guest, and until the role is known', () => {
    const hrefs = () =>
      within(screen.getByRole('navigation', { name: 'Settings' }))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'));
    const { unmount } = renderWithProviders(<SettingsNav role="guest" />, {
      route: '/settings#server',
    });
    expect(hrefs()).toEqual(['#following', '#sources', '#people', '#appearance', '#account']);
    expect(screen.getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    unmount();
    renderWithProviders(<SettingsNav role={null} />, { route: '/settings' });
    expect(hrefs()).toEqual(['#following', '#sources', '#people', '#appearance', '#account']);
  });

  it('links to the privacy policy', () => {
    renderWithProviders(<SettingsNav role="guest" />, { route: '/settings' });
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });

  it('marks the section in the URL', () => {
    renderWithProviders(<SettingsNav role="admin" />, { route: '/settings#people' });
    expect(screen.getByRole('link', { name: 'Journalists & creators' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.getByRole('link', { name: 'Following' })).not.toHaveAttribute('aria-current');
  });
});
