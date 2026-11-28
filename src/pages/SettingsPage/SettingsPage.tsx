import { FollowModal } from '@/components/shared';
import { useAuth, useDeleteAccount, useRole, useSignOut } from '@/features/auth';
import { useFollowModal } from '@/features/following';
// Journalists & creators is hidden for now, to do later. Uncomment the lines marked "creators"
// here, and its entry in SETTINGS_SECTIONS (SettingsNav).
import {
  AccountSettings,
  AppearanceSettings,
  // CreatorsSettings, // creators
  FollowingSettings,
  NewsSourcesSettings,
  SettingsNav,
  useAppearance,
  // useCreatorSearch, // creators
  // useCreators, // creators
  useFollowingSettings,
  useNewsSources,
} from '@/features/settings';
import './SettingsPage.scss';

/**
 * Settings: Following, News sources, Appearance and Account (deleting data or an account is
 * guest-only). Journalists & creators is hidden for now.
 */
export const SettingsPage = () => {
  const isGuest = useAuth().status === 'guest';
  const role = useRole();
  const following = useFollowingSettings();
  const followModal = useFollowModal();
  const sources = useNewsSources();
  // const creators = useCreators(); // creators
  // const search = useCreatorSearch(); // creators
  const appearance = useAppearance();
  const account = useDeleteAccount();
  const signOut = useSignOut();

  return (
    <div className="settings-page">
      <SettingsNav />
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
          {/* <CreatorsSettings creators={creators} search={search} /> creators */}
          <AppearanceSettings appearance={appearance} />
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
