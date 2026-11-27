import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { ClearUsersState } from '@/features/auth';
import { UsersSettings } from './UsersSettings';

const makeUsers = (overrides: Partial<ClearUsersState> = {}): ClearUsersState => ({
  isOpen: false,
  open: fn(),
  close: fn(),
  typed: '',
  setTyped: fn(),
  canConfirm: false,
  confirm: fn(),
  isPending: false,
  error: null,
  guestStatus: 'ready',
  guestCount: 2,
  retryCount: fn(),
  cleared: null,
  ...overrides,
});

const meta = {
  title: 'Settings/UsersSettings',
  component: UsersSettings,
  args: { users: makeUsers() },
} satisfies Meta<typeof UsersSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Confirming: Story = { args: { users: makeUsers({ isOpen: true }) } };

export const Cleared: Story = { args: { users: makeUsers({ guestCount: 0, cleared: 2 }) } };

export const Empty: Story = { args: { users: makeUsers({ guestCount: 0 }) } };

export const Loading: Story = { args: { users: makeUsers({ guestStatus: 'loading' }) } };

export const ErrorState: Story = { args: { users: makeUsers({ guestStatus: 'error' }) } };

export const Dark: Story = { globals: { theme: 'dark' } };
