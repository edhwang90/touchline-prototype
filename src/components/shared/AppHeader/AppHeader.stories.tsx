import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppHeader } from './AppHeader';

const meta = {
  title: 'Shared/AppHeader',
  component: AppHeader,
  args: { updated: 'Last updated 07:45 am, in 15 minute intervals' },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnHome: Story = {};

export const OnRumorTracker: Story = {
  parameters: { route: '/rumors' },
};

export const OnSettings: Story = {
  parameters: { route: '/settings' },
};

/** The admin's header: an Administration link after Settings. */
export const OnAdministration: Story = {
  args: { isAdmin: true },
  parameters: { route: '/administration' },
};
