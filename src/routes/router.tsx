import { createBrowserRouter } from 'react-router';
import { PATHS } from '@/config/paths';
import { MainLayout } from '@/layout/MainLayout';
import { HomePage, NotFoundPage, RumoursPage, SettingsPage, SignInPage } from '@/pages';
import { ProtectedRoute } from './ProtectedRoute';

/** Every page in the app. Signed-in pages sit inside ProtectedRoute and MainLayout. */
export const router = createBrowserRouter([
  { path: PATHS.signIn, element: <SignInPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: PATHS.rumours, element: <RumoursPage /> },
          { path: PATHS.settings, element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
