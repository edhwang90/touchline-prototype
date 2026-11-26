import { Outlet } from 'react-router';
import { AppHeader } from '@/components/shared';
import './MainLayout.scss';

/** Page frame for signed-in pages: the header, then the current page. */
export const MainLayout = () => {
  return (
    <div className="main-layout">
      <AppHeader />
      <div className="main-layout-body">
        <Outlet />
      </div>
    </div>
  );
};
