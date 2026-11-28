import { Outlet } from 'react-router';
import { AppHeader } from '@/components/shared';
import { useFeedUpdated } from '@/features/feed';
import './MainLayout.scss';

/** Page frame for signed-in pages: the header, then the current page. */
export const MainLayout = () => {
  const updated = useFeedUpdated();

  return (
    <div className="main-layout">
      <AppHeader updated={updated} />
      <div className="main-layout-body">
        <Outlet />
      </div>
    </div>
  );
};
