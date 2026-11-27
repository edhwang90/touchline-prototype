import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { type AppearanceState, buildTimeZones } from '../../hooks/useAppearance';
import { AppearanceSettings } from './AppearanceSettings';

const appearance: AppearanceState = {
  theme: 'system',
  setTheme: fn(),
  timeZones: buildTimeZones('America/New_York'),
  timeZone: '',
  setTimeZone: fn(),
  clock: '24h',
  setClock: fn(),
};

const meta = {
  title: 'Settings/AppearanceSettings',
  component: AppearanceSettings,
  args: { appearance },
} satisfies Meta<typeof AppearanceSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Appearance has no loading, empty or error state: it lives on this device. */
export const Default: Story = {};

export const DarkPicked: Story = {
  args: { appearance: { ...appearance, theme: 'dark', timeZone: 'Europe/London', clock: '12h' } },
  globals: { theme: 'dark' },
};
