import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { type AppearanceState, buildTimeZones } from '../../hooks/useAppearance';
import { AppearanceSettings } from './AppearanceSettings';

const makeAppearance = (overrides: Partial<AppearanceState> = {}): AppearanceState => ({
  theme: 'system',
  setTheme: vi.fn(),
  timeZones: buildTimeZones('America/New_York'),
  timeZone: '',
  setTimeZone: vi.fn(),
  clock: '24h',
  setClock: vi.fn(),
  ...overrides,
});

describe('AppearanceSettings', () => {
  it('shows the current theme, time zone and clock', () => {
    render(<AppearanceSettings appearance={makeAppearance()} />);
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Time zone' })).toHaveDisplayValue(
      'America/New_York (your device)',
    );
    expect(screen.getByRole('combobox', { name: 'Clock' })).toHaveDisplayValue('24-hour');
  });

  it('picks a theme, time zone and clock', async () => {
    const appearance = makeAppearance();
    render(<AppearanceSettings appearance={appearance} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Time zone' }),
      'Europe/Madrid',
    );
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Clock' }), '12-hour');
    expect(appearance.setTheme).toHaveBeenCalledWith('dark');
    expect(appearance.setTimeZone).toHaveBeenCalledWith('Europe/Madrid');
    expect(appearance.setClock).toHaveBeenCalledWith('12h');
  });
});
