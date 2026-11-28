import { Navigate, Outlet } from 'react-router';
import { PATHS } from '@/config/paths';
import { useRole } from '@/features/auth';

/**
 * Shows child routes to the admin only and sends everyone else home. This keeps the pages out of
 * sight; the lock is in the database, where RLS keeps what they read (like the feedback sheet's
 * ID in app_settings) to the admin.
 */
export const AdminRoute = () => {
  const role = useRole();
  if (role === null) return null;
  return role === 'admin' ? <Outlet /> : <Navigate to={PATHS.home} replace />;
};
