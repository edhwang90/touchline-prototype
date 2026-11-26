import { Link } from 'react-router';
import { PATHS } from '@/config/paths';
import '../placeholder.scss';

/** Shown for any URL that isn't a page. */
export const NotFoundPage = () => {
  return (
    <main className="placeholder-page">
      <h1 className="placeholder-page-title">Page not found</h1>
      <p className="placeholder-page-text">
        <Link to={PATHS.home} className="placeholder-page-link">
          Back to Home
        </Link>
      </p>
    </main>
  );
};
