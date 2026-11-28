import { createBrowserRouter, type RouteObject } from 'react-router';
import { PATHS } from '@/config/paths';
import { MainLayout } from '@/layout/MainLayout';
import { HomePage, NotFoundPage, PrivacyPage, RumorsPage, SettingsPage, SignInPage } from '@/pages';
import { AdminRoute } from './AdminRoute';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Every page in the app. Sign in and Privacy are public. Signed-in pages sit inside ProtectedRoute
 * and MainLayout, and Administration inside AdminRoute too.
 */
export const routes: RouteObject[] = [
  { path: PATHS.signIn, element: <SignInPage /> },
  { path: PATHS.privacy, element: <PrivacyPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: PATHS.rumors, element: <RumorsPage /> },
          { path: PATHS.settings, element: <SettingsPage /> },
          {
            element: <AdminRoute />,
            children: [
              {
                path: PATHS.administration,
                // Loaded on demand, so only the admin downloads Highcharts.
                lazy: async () => ({
                  Component: (await import('@/pages/AdministrationPage')).AdministrationPage,
                }),
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

/** The app's router, built from `routes`. */
export const router = createBrowserRouter(routes);
