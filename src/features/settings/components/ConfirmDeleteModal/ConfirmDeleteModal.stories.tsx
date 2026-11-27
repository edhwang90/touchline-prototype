import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { TypedConfirmState } from '@/features/auth';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const makeState = (overrides: Partial<TypedConfirmState> = {}): TypedConfirmState => ({
  isOpen: true,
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
  title: 'Settings/ConfirmDeleteModal',
  component: ConfirmDeleteModal,
  args: {
    state: makeState(),
    title: 'Clear all users and their data',
    description:
      'Deletes every guest account and everything they follow, pin and rate. Your account, the catalog, stories, rumours and matches stay. This can’t be undone.',
    confirmLabel: 'Clear all users',
  },
} satisfies Meta<typeof ConfirmDeleteModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Typed: Story = { args: { state: makeState({ typed: 'DELETE', canConfirm: true }) } };

export const Deleting: Story = { args: { state: makeState({ typed: 'DELETE', isPending: true }) } };

export const ErrorState: Story = {
  args: {
    state: makeState({
      typed: 'DELETE',
      canConfirm: true,
      error: 'Cleared 1 of 2, then: Database error deleting user',
    }),
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
