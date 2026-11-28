import { toast } from 'sonner';
import { type ClockFormat, type ThemePreference, useUiStore } from '@/store';

// Zones offered besides the device's own.
const TIME_ZONES = ['Europe/London', 'Europe/Madrid'];

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

/** One time zone option. The device's own has the value "". */
export interface TimeZoneOption {
  value: string;
  label: string;
}

/** The device's zone first, labelled as such, then the others it isn't already. */
export const buildTimeZones = (deviceZone: string): TimeZoneOption[] => [
  { value: '', label: `${deviceZone} (your device)` },
  ...TIME_ZONES.filter((zone) => zone !== deviceZone).map((zone) => ({ value: zone, label: zone })),
];

/** Appearance: theme, time zone and clock. They belong to this device, so they live in the UI store. */
export const useAppearance = () => {
  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);
  const timeZone = useUiStore((state) => state.timeZone);
  const setTimeZone = useUiStore((state) => state.setTimeZone);
  const clock = useUiStore((state) => state.clock);
  const setClock = useUiStore((state) => state.setClock);
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const timeZones = buildTimeZones(deviceZone);

  return {
    theme,
    setTheme: (next: ThemePreference) => {
      setTheme(next);
      toast.success(`Theme set to ${THEME_LABELS[next]}`);
    },
    timeZones,
    /** The picked option's value: "" while it's the device's zone. */
    timeZone: timeZone === null || timeZone === deviceZone ? '' : timeZone,
    setTimeZone: (value: string) => {
      setTimeZone(value || null);
      toast.success(`Time zone set to ${timeZones.find((z) => z.value === value)?.label ?? value}`);
    },
    clock,
    setClock: (next: ClockFormat) => {
      setClock(next);
      toast.success(`Clock set to ${next === '24h' ? '24-hour' : '12-hour'}`);
    },
  } as const;
};

/** Everything the Appearance section needs, as returned by `useAppearance`. */
export type AppearanceState = ReturnType<typeof useAppearance>;
