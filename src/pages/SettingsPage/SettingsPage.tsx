import { FollowModal } from '@/components/shared';
import { useAuth, useClearUsers, useDeleteAccount, useRole, useSignOut } from '@/features/auth';
import { useFollowModal } from '@/features/following';
import {
  AccountSettings,
  AppearanceSettings,
  CreatorsSettings,
  FollowingSettings,
  NewsSourcesSettings,
  ServerSettings,
  SettingsNav,
  UsersSettings,
  useAppearance,
  useCreatorSearch,
  useCreators,
  useFollowingSettings,
  useNewsSources,
  useScoresProvider,
} from '@/features/settings';
import './SettingsPage.scss';

/**
 * Settings: Following, News sources, Journalists & creators and Appearance, then Server & data and
 * Users for the admin, then Account for everyone (Delete my account is guest-only).
 */
export const SettingsPage = () => {
  const isGuest = useAuth().status === 'guest';
  const role = useRole();
  const following = useFollowingSettings();
  const followModal = useFollowModal();
  const sources = useNewsSources();
  const creators = useCreators();
  const search = useCreatorSearch();
  const appearance = useAppearance();
  const scores = useScoresProvider();
  const users = useClearUsers();
  const account = useDeleteAccount();
  const signOut = useSignOut();

  return (
    <div className="settings-page">
      <SettingsNav role={role} />
      <main className="settings-page-main">
        <div className="settings-page-content">
          <p className="settings-page-note">
            <span className="settings-page-note-icon" aria-hidden="true">
              i
            </span>
            {isGuest
              ? 'Changes save in this browser as you make them.'
              : 'Changes save to your Touchline server as you make them.'}
          </p>
          <FollowingSettings following={following} onAddClick={followModal.open} />
          <NewsSourcesSettings sources={sources} />
          <CreatorsSettings creators={creators} search={search} />
          <AppearanceSettings appearance={appearance} />
          {role === 'admin' && (
            <>
              <ServerSettings scores={scores} />
              <UsersSettings users={users} />
            </>
          )}
          <AccountSettings
            signOut={signOut}
            account={account}
            canDelete={role === 'guest'}
            savedIn={isGuest ? 'browser' : 'account'}
          />
        </div>
      </main>
      <FollowModal {...followModal} />
    </div>
  );
};
