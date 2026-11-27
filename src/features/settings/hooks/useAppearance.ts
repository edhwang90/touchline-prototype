import { useUiStore } from '@/store';

// Zones offered besides the device's own.
const TIME_ZONES = ['Europe/London', 'Europe/Madrid'];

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

  return {
    theme,
    setTheme,
    timeZones: buildTimeZones(deviceZone),
    /** The picked option's value: "" while it's the device's zone. */
    timeZone: timeZone === null || timeZone === deviceZone ? '' : timeZone,
    setTimeZone: (value: string) => setTimeZone(value || null),
    clock,
    setClock,
  } as const;
};

/** Everything the Appearance section needs, as returned by `useAppearance`. */
export type AppearanceState = ReturnType<typeof useAppearance>;
