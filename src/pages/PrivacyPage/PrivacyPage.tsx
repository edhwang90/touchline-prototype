import { Link } from 'react-router';
import { PATHS } from '@/config/paths';
import { PRIVACY_POLICY } from './privacyPolicy';
import './PrivacyPage.scss';

/** The privacy policy. Public: anyone can read it before signing up. */
export const PrivacyPage = () => {
  return (
    <main className="privacy-page">
      <article className="privacy-page-content">
        <p className="privacy-page-brand">
          <span className="privacy-page-logo" aria-hidden="true" />
          Touchline
        </p>
        <h1 className="privacy-page-title">Privacy</h1>
        {PRIVACY_POLICY.isPlaceholder && (
          <p className="privacy-page-placeholder" role="note">
            Placeholder text. The real privacy policy will replace it before launch.
          </p>
        )}
        {PRIVACY_POLICY.paragraphs.map((paragraph) => (
          <p key={paragraph} className="privacy-page-text">
            {paragraph}
          </p>
        ))}
        <p className="privacy-page-back">
          <Link to={PATHS.home} className="privacy-page-link">
            Back to Touchline
          </Link>
        </p>
      </article>
    </main>
  );
};
