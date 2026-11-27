import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { TypedConfirmState } from '@/features/auth';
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

const meta = {
  title: 'Settings/AccountSettings',
  component: AccountSettings,
  args: { account: makeAccount() },
} satisfies Meta<typeof AccountSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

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
