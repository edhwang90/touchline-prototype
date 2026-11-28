import { SettingsSection } from '@/features/settings';
import { FeedbackDashboard, useFeedback } from '@/features/sheets';
import './AdministrationPage.scss';

/** Administration, for the admin only (AdminRoute keeps everyone else out): the Feedback dashboard. */
export const AdministrationPage = () => {
  const feedback = useFeedback();

  return (
    <main className="administration-page">
      <div className="administration-page-content">
        <h1 className="administration-page-title">Administration</h1>
        <SettingsSection
          id="feedback"
          title="Feedback"
          intro="Responses to the feedback form, read from its Google Sheet."
        >
          <FeedbackDashboard feedback={feedback} />
        </SettingsSection>
      </div>
    </main>
  );
};
