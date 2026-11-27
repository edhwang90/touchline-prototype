import { Button } from '@/components/ui';
import type { TypedConfirmState } from '@/features/auth';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { SettingsSection } from '../SettingsSection';

/** Props for AccountSettings. */
export interface AccountSettingsProps {
  /** Usually the result of `useDeleteAccount()`. */
  account: TypedConfirmState;
}

/** Account, for a guest: delete their account and everything saved to it. */
export const AccountSettings = ({ account }: AccountSettingsProps) => {
  return (
    <SettingsSection
      id="account"
      title="Account"
      intro="Your follows, pins, sources and ratings are saved to your account."
    >
      <Button onClick={account.open}>Delete my account</Button>
      <ConfirmDeleteModal
        state={account}
        title="Delete my account"
        description="Deletes your account and everything you follow, pin and rate. This can’t be undone."
        confirmLabel="Delete my account"
      />
    </SettingsSection>
  );
};
