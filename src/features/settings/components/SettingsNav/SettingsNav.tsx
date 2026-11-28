import { Link, useLocation } from 'react-router';
import { PATHS } from '@/config/paths';
import './SettingsNav.scss';

/** The Settings sections, by anchor, in page order. */
export const SETTINGS_SECTIONS = [
  { id: 'following', label: 'Following' },
  { id: 'sources', label: 'News sources' },
  // Hidden for now, with the section on SettingsPage. Uncomment both together.
  // { id: 'people', label: 'Journalists & creators' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'account', label: 'Account' },
] as const;

/** The Settings column: the page heading and links to each section. The URL hash marks the current one. */
export const SettingsNav = () => {
  const { hash } = useLocation();
  const current = SETTINGS_SECTIONS.some((s) => `#${s.id}` === hash)
    ? hash.slice(1)
    : SETTINGS_SECTIONS[0].id;

  return (
    <aside className="settings-nav" aria-label="Settings sections">
      <h1 className="settings-nav-title">Settings</h1>
      <nav aria-label="Settings">
        <ul className="settings-nav-list">
          {SETTINGS_SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={section.id === current ? 'location' : undefined}
                className={
                  section.id === current
                    ? 'settings-nav-link settings-nav-link-current'
                    : 'settings-nav-link'
                }
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Link to={PATHS.privacy} className="settings-nav-privacy">
        Privacy
      </Link>
    </aside>
  );
};
