import { Moon, Sun } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { PATHS } from '@/config/paths';
import { useThemeToggle } from '@/hooks';
import './AppHeader.scss';

const NAV_ITEMS = [
  { to: PATHS.home, label: 'Home', end: true },
  { to: PATHS.rumours, label: 'Rumour tracker', end: false },
  { to: PATHS.settings, label: 'Settings', end: false },
] as const;

/**
 * Top bar: Touchline logo, the main navigation and the light/dark toggle.
 * The current page is marked for screen readers.
 */
export const AppHeader = () => {
  const theme = useThemeToggle();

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
      <button
        type="button"
        className="app-header-theme"
        aria-label="Dark theme"
        aria-pressed={theme.isDark}
        title={theme.isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        onClick={theme.toggle}
      >
        {theme.isDark ? (
          <Sun size={16} aria-hidden="true" />
        ) : (
          <Moon size={16} aria-hidden="true" />
        )}
      </button>
    </header>
  );
};
