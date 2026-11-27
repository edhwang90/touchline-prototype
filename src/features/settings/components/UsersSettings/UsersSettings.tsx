import { Button } from '@/components/ui';
import { type ClearUsersState, guestCountLabel } from '@/features/auth';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';
import { SettingsSection } from '../SettingsSection';
import './UsersSettings.scss';

/** Props for UsersSettings. */
export interface UsersSettingsProps {
  /** Usually the result of `useClearUsers()`. */
  users: ClearUsersState;
}

/** Users, for the admin: how many guests have signed up, and clearing them all. */
export const UsersSettings = ({ users }: UsersSettingsProps) => {
  return (
    <SettingsSection
      id="users"
      title="Users"
      intro="Anyone can sign up with their email. They get a guest account with their own follows, pins and sources."
    >
      <div className="users-settings-card">
        {users.guestStatus === 'loading' && (
          <p className="users-settings-text" role="status">
            Counting guest accounts…
          </p>
        )}
        {users.guestStatus === 'error' && (
          <div className="users-settings-text" role="alert">
            <p>Couldn’t count guest accounts.</p>
            <Button onClick={users.retryCount}>Try again</Button>
          </div>
        )}
        {users.guestStatus === 'ready' && (
          <p className="users-settings-text">{guestCountLabel(users.guestCount)}</p>
        )}
        {users.cleared !== null && (
          <p className="users-settings-done" role="status">
            Cleared {guestCountLabel(users.cleared).toLowerCase()}.
          </p>
        )}
        <Button
          className="users-settings-clear"
          onClick={users.open}
          disabled={users.guestStatus !== 'ready' || users.guestCount === 0}
        >
          Clear all users and their data
        </Button>
      </div>
      <ConfirmDeleteModal
        state={users}
        title="Clear all users and their data"
        description="Deletes every guest account and everything they follow, pin and rate. Your account, the catalog, stories, rumours and matches stay. This can’t be undone."
        confirmLabel="Clear all users"
      />
    </SettingsSection>
  );
};
