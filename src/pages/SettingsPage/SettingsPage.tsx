import { FollowModal } from '@/components/shared';
import { useRole } from '@/features/auth';
import { useFollowModal } from '@/features/following';
import {
  AppearanceSettings,
  CreatorsSettings,
  FollowingSettings,
  NewsSourcesSettings,
  ServerSettings,
  SettingsNav,
  useAppearance,
  useCreatorSearch,
  useCreators,
  useFollowingSettings,
  useNewsSources,
  useScoresProvider,
} from '@/features/settings';
import './SettingsPage.scss';

/** Settings: Following, News sources, Journalists & creators, Appearance, and for the admin Server & data. */
export const SettingsPage = () => {
  const role = useRole();
  const following = useFollowingSettings();
  const followModal = useFollowModal();
  const sources = useNewsSources();
  const creators = useCreators();
  const search = useCreatorSearch();
  const appearance = useAppearance();
  const scores = useScoresProvider();

  return (
    <div className="settings-page">
      <SettingsNav role={role} />
      <main className="settings-page-main">
        <div className="settings-page-content">
          <p className="settings-page-note">
            <span className="settings-page-note-icon" aria-hidden="true">
              i
            </span>
            Changes save to your Touchline server as you make them.
          </p>
          <FollowingSettings following={following} onAddClick={followModal.open} />
          <NewsSourcesSettings sources={sources} />
          <CreatorsSettings creators={creators} search={search} />
          <AppearanceSettings appearance={appearance} />
          {role === 'admin' && <ServerSettings scores={scores} />}
        </div>
      </main>
      <FollowModal {...followModal} />
    </div>
  );
};
