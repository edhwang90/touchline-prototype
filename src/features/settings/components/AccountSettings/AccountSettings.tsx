import { Button } from '@/components/ui';
import type { SignOutState, TypedConfirmState } from '@/features/auth';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { SettingsSection } from '../SettingsSection';
import './AccountSettings.scss';

const COPY = {
  browser: {
    intro:
      'Your follows, pins, sources and ratings are saved in this browser only. Clearing your browser data deletes them.',
    deleteLabel: 'Delete my data',
    description:
      'Deletes everything you follow, pin and rate from this browser. This can’t be undone.',
  },
  account: {
    intro: 'Your follows, pins, sources and ratings are saved to your account.',
    deleteLabel: 'Delete my account',
    description:
      'Deletes your account and everything you follow, pin and rate. This can’t be undone.',
  },
} as const satisfies Record<
  AccountSettingsProps['savedIn'],
  { intro: string; deleteLabel: string; description: string }
>;

/** Props for AccountSettings. */
export interface AccountSettingsProps {
  /** Usually the result of `useSignOut()`. */
  signOut: SignOutState;
  /** Usually the result of `useDeleteAccount()`. */
  account: TypedConfirmState;
  /** Guests can delete their data or account here. The admin can't. */
  canDelete: boolean;
  /** "browser" for a guest, whose data lives in this browser. "account" for a Supabase account. */
  savedIn: 'browser' | 'account';
}

/**
 * Account: sign out, and for a guest, delete everything they saved: in this browser ("Delete my
 * data") or in their account ("Delete my account").
 */
export const AccountSettings = ({ signOut, account, canDelete, savedIn }: AccountSettingsProps) => {
  const copy = COPY[savedIn];
  return (
    <SettingsSection id="account" title="Account" intro={copy.intro}>
      <div className="account-settings-actions">
        <Button onClick={signOut.signOut} disabled={signOut.isPending}>
          {signOut.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
        {canDelete && <Button onClick={account.open}>{copy.deleteLabel}</Button>}
      </div>
      {signOut.error && (
        <p className="account-settings-error" role="alert">
          Couldn’t sign out: {signOut.error}
        </p>
      )}
      {canDelete && (
        <ConfirmDeleteModal
          state={account}
          title={copy.deleteLabel}
          description={copy.description}
          confirmLabel={copy.deleteLabel}
        />
      )}
    </SettingsSection>
  );
};
