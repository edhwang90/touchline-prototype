import { Link } from 'react-router';
import { PATHS } from '@/config/paths';
import { type PolicyLine, PRIVACY_POLICY } from './privacyPolicy';
import './PrivacyPage.scss';

const Line = ({ line }: { line: PolicyLine }) => (
  <>
    {line.label && <strong>{line.label}</strong>} {line.text}
  </>
);

/** The privacy policy. Public: anyone can read it before signing up. */
export const PrivacyPage = () => {
  return (
    <main className="privacy-page">
      <article className="privacy-page-content">
        <p className="privacy-page-brand">
          <span className="privacy-page-logo" aria-hidden="true" />
          Touchline
        </p>
        <h1 className="privacy-page-title">Privacy Policy</h1>
        <p className="privacy-page-text">
          <strong>Effective Date:</strong> {PRIVACY_POLICY.effectiveDate}
        </p>
        {PRIVACY_POLICY.sections.map((section) => (
          <section key={section.heading} aria-label={section.heading}>
            <h2 className="privacy-page-heading">{section.heading}</h2>
            {section.blocks.map((block, index) =>
              block.kind === 'paragraph' ? (
                <p key={index} className="privacy-page-text">
                  <Line line={block.line} />
                </p>
              ) : (
                <ul key={index} className="privacy-page-list">
                  {block.items.map((item) => (
                    <li key={item.text}>
                      <Line line={item} />
                    </li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
        <p className="privacy-page-text">
          <strong>Email:</strong>{' '}
          <a href={`mailto:${PRIVACY_POLICY.contactEmail}`} className="privacy-page-link">
            {PRIVACY_POLICY.contactEmail}
          </a>
        </p>
        <p className="privacy-page-back">
          <Link to={PATHS.home} className="privacy-page-link">
            Back to Touchline
          </Link>
        </p>
      </article>
    </main>
  );
};
