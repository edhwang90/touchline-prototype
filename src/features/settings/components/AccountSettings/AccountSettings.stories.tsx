import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { SignOutState, TypedConfirmState } from '@/features/auth';
import { AccountSettings } from './AccountSettings';

const makeAccount = (overrides: Partial<TypedConfirmState> = {}): TypedConfirmState => ({
  isOpen: false,
  open: fn(),
  close: fn(),
  typed: '',
  setTyped: fn(),
  canConfirm: false,
  confirm: fn(),
  isPending: false,
  error: null,
  ...overrides,
});

const makeSignOut = (overrides: Partial<SignOutState> = {}): SignOutState => ({
  signOut: fn(),
  isPending: false,
  error: null,
  ...overrides,
});

const meta = {
  title: 'Settings/AccountSettings',
  component: AccountSettings,
  args: { signOut: makeSignOut(), account: makeAccount(), canDelete: true, savedIn: 'account' },
} satisfies Meta<typeof AccountSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A guest with an account: Sign out and Delete my account. */
export const Default: Story = {};

/** A guest with no account, whose data is in this browser: Sign out and Delete my data. */
export const Browser: Story = { args: { savedIn: 'browser' } };

export const BrowserConfirming: Story = {
  args: { savedIn: 'browser', account: makeAccount({ isOpen: true }) },
};

export const BrowserDark: Story = { args: { savedIn: 'browser' }, globals: { theme: 'dark' } };

/** The admin can't delete their account here. */
export const Admin: Story = { args: { canDelete: false } };

export const SigningOut: Story = { args: { signOut: makeSignOut({ isPending: true }) } };

export const SignOutError: Story = { args: { signOut: makeSignOut({ error: 'Network error' }) } };

export const Confirming: Story = { args: { account: makeAccount({ isOpen: true }) } };

export const ErrorState: Story = {
  args: {
    account: makeAccount({
      isOpen: true,
      typed: 'DELETE',
      canConfirm: true,
      error: 'Request failed with status code 500',
    }),
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
