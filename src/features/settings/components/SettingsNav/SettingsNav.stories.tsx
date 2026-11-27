import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsNav } from './SettingsNav';

const meta = {
  title: 'Settings/SettingsNav',
  component: SettingsNav,
  args: { role: 'admin' },
  parameters: { layout: 'fullscreen', route: '/settings' },
} satisfies Meta<typeof SettingsNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OnASection: Story = { parameters: { route: '/settings#sources' } };

export const Guest: Story = { args: { role: 'guest' } };

export const Dark: Story = { globals: { theme: 'dark' } };
