import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SettingsSection } from './SettingsSection';

describe('SettingsSection', () => {
  it('is a region named by its heading, with the anchor the nav links to', () => {
    render(
      <SettingsSection id="appearance" title="Appearance" intro="Theme and time display.">
        <p>Controls</p>
      </SettingsSection>,
    );
    const region = screen.getByRole('region', { name: 'Appearance' });
    expect(region).toHaveAttribute('id', 'appearance');
    expect(region).toHaveTextContent('Theme and time display.Controls');
    expect(screen.getByRole('heading', { level: 2, name: 'Appearance' })).toBeInTheDocument();
  });
});
