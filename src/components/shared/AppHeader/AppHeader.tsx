import { Link, NavLink } from 'react-router';
import { PATHS } from '@/config/paths';
import './AppHeader.scss';

const NAV_ITEMS = [
  { to: PATHS.home, label: 'Home', end: true },
  { to: PATHS.rumours, label: 'Rumour tracker', end: false },
  { to: PATHS.settings, label: 'Settings', end: false },
] as const;

/** Props for AppHeader. */
export interface AppHeaderProps {
  /** e.g. "Last updated 07:45 am, in 15 minute intervals". Usually from `useFeedUpdated()`. */
  updated: string;
}

/**
 * Top bar: Touchline logo, the main navigation and when the news last updated.
 * The current page is marked for screen readers.
 */
export const AppHeader = ({ updated }: AppHeaderProps) => {
  return (
    <header className="app-header">
      <Link to={PATHS.home} className="app-header-brand">
        <span className="app-header-logo" aria-hidden="true" />
        Touchline
      </Link>
      <nav aria-label="Main">
        <ul className="app-header-nav">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? 'app-header-link app-header-link-active' : 'app-header-link'
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <p className="app-header-updated">{updated}</p>
    </header>
  );
};
