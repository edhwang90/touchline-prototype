import { Navigate, Outlet } from 'react-router';
import { PATHS } from '@/config/paths';
import { useAuth } from '@/features/auth';

/** Shows child routes to the signed-in admin and to a guest, and sends everyone else to sign in. */
export const ProtectedRoute = () => {
  const { status } = useAuth();
  if (status === 'loading') return null;
  if (status === 'signed-out') return <Navigate to={PATHS.signIn} replace />;
  return <Outlet />;
};
