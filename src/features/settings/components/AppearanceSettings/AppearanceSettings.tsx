import type { ClockFormat, ThemePreference } from '@/store';
import type { AppearanceState } from '../../hooks/useAppearance';
import { SettingsSection } from '../SettingsSection';
import './AppearanceSettings.scss';

/** Props for AppearanceSettings. */
export interface AppearanceSettingsProps {
  /** Usually the result of `useAppearance()`. */
  appearance: AppearanceState;
}

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const CLOCKS: { value: ClockFormat; label: string }[] = [
  { value: '24h', label: '24-hour' },
  { value: '12h', label: '12-hour' },
];

/** Appearance: Light, Dark or System theme, the time zone, and the clock. */
export const AppearanceSettings = ({ appearance }: AppearanceSettingsProps) => {
  return (
    <SettingsSection id="appearance" title="Appearance" intro="Theme and time display.">
      <div className="appearance-settings-controls">
        <div role="radiogroup" aria-label="Theme" className="appearance-settings-themes">
          {THEMES.map((theme) => (
            <label
              key={theme.value}
              className={
                theme.value === appearance.theme
                  ? 'appearance-settings-theme appearance-settings-theme-checked'
                  : 'appearance-settings-theme'
              }
            >
              <input
                type="radio"
                name="theme"
                className="appearance-settings-radio"
                checked={theme.value === appearance.theme}
                onChange={() => appearance.setTheme(theme.value)}
              />
              {theme.label}
            </label>
          ))}
        </div>

        <label className="appearance-settings-field">
          Time zone
          <select
            className="appearance-settings-select"
            value={appearance.timeZone}
            onChange={(event) => appearance.setTimeZone(event.target.value)}
          >
            {appearance.timeZones.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </select>
        </label>

        <label className="appearance-settings-field">
          Clock
          <select
            className="appearance-settings-select"
            value={appearance.clock}
            onChange={(event) => {
              const clock = CLOCKS.find((c) => c.value === event.target.value);
              if (clock) appearance.setClock(clock.value);
            }}
          >
            {CLOCKS.map((clock) => (
              <option key={clock.value} value={clock.value}>
                {clock.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </SettingsSection>
  );
};
