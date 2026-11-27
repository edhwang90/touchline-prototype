import { Link, useLocation } from 'react-router';
import { PATHS } from '@/config/paths';
import type { UserRole } from '@/features/auth';
import './SettingsNav.scss';

/** The Settings sections, by anchor, in page order. A `role` limits a section to that role. */
export const SETTINGS_SECTIONS = [
  { id: 'following', label: 'Following', role: null },
  { id: 'sources', label: 'News sources', role: null },
  { id: 'people', label: 'Journalists & creators', role: null },
  { id: 'appearance', label: 'Appearance', role: null },
  { id: 'server', label: 'Server & data', role: 'admin' },
  { id: 'users', label: 'Users', role: 'admin' },
  { id: 'account', label: 'Account', role: 'guest' },
] as const satisfies readonly { id: string; label: string; role: UserRole | null }[];

/** Props for SettingsNav. */
export interface SettingsNavProps {
  /** The signed-in user's role, or null while it loads: only shared sections show then. */
  role: UserRole | null;
}

/** The Settings column: the page heading and links to each section. The URL hash marks the current one. */
export const SettingsNav = ({ role }: SettingsNavProps) => {
  const { hash } = useLocation();
  const sections = SETTINGS_SECTIONS.filter((s) => s.role === null || s.role === role);
  const current = sections.some((s) => `#${s.id}` === hash)
    ? hash.slice(1)
    : SETTINGS_SECTIONS[0].id;

  return (
    <aside className="settings-nav" aria-label="Settings sections">
      <h1 className="settings-nav-title">Settings</h1>
      <nav aria-label="Settings">
        <ul className="settings-nav-list">
          {sections.map((section) => (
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
