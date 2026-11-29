import { Link, NavLink } from 'react-router';
import { PATHS } from '@/config/paths';
import './AppHeader.scss';

const NAV_ITEMS = [
  { to: PATHS.home, label: 'Home', end: true },
  // { to: PATHS.rumors, label: 'Rumor tracker', end: false },
  { to: PATHS.settings, label: 'Settings', end: false },
] as const;

const ADMIN_ITEM = { to: PATHS.administration, label: 'Administration', end: false } as const;

/** Props for AppHeader. */
export interface AppHeaderProps {
  /** e.g. "Last updated 07:45 am, in 15 minute intervals". Usually from `useFeedUpdated()`. */
  updated: string;
  /** Adds the Administration link. Pass true only once `useRole()` says admin. */
  isAdmin?: boolean;
}

/**
 * Top bar: Touchline logo, the main navigation and when the news last updated.
 * The current page is marked for screen readers.
 */
export const AppHeader = ({ updated, isAdmin = false }: AppHeaderProps) => {
  const items = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;

  return (
    <header className="app-header">
      <Link to={PATHS.home} className="app-header-brand">
        <span className="app-header-logo" aria-hidden="true" />
        Touchline
      </Link>
      <nav aria-label="Main">
        <ul className="app-header-nav">
          {items.map((item) => (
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
