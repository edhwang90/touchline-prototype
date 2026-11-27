import { Button } from '@/components/ui';
import type { SignOutState, TypedConfirmState } from '@/features/auth';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { SettingsSection } from '../SettingsSection';
import './AccountSettings.scss';

/** Props for AccountSettings. */
export interface AccountSettingsProps {
  /** Usually the result of `useSignOut()`. */
  signOut: SignOutState;
  /** Usually the result of `useDeleteAccount()`. */
  account: TypedConfirmState;
  /** Guests can delete their account here. The admin can't. */
  canDelete: boolean;
}

/** Account: sign out, and for a guest, delete their account and everything saved to it. */
export const AccountSettings = ({ signOut, account, canDelete }: AccountSettingsProps) => {
  return (
    <SettingsSection
      id="account"
      title="Account"
      intro="Your follows, pins, sources and ratings are saved to your account."
    >
      <div className="account-settings-actions">
        <Button onClick={signOut.signOut} disabled={signOut.isPending}>
          {signOut.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
        {canDelete && <Button onClick={account.open}>Delete my account</Button>}
      </div>
      {signOut.error && (
        <p className="account-settings-error" role="alert">
          Couldn’t sign out: {signOut.error}
        </p>
      )}
      {canDelete && (
        <ConfirmDeleteModal
          state={account}
          title="Delete my account"
          description="Deletes your account and everything you follow, pin and rate. This can’t be undone."
          confirmLabel="Delete my account"
        />
      )}
    </SettingsSection>
  );
};
