import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsSection } from './SettingsSection';

const meta = {
  title: 'Settings/SettingsSection',
  component: SettingsSection,
  args: {
    id: 'appearance',
    title: 'Appearance',
    intro: 'Theme and time display.',
    children: <p>Section controls go here.</p>,
  },
} satisfies Meta<typeof SettingsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { globals: { theme: 'dark' } };
