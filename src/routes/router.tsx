import { createBrowserRouter, type RouteObject } from 'react-router';
import { PATHS } from '@/config/paths';
import { MainLayout } from '@/layout/MainLayout';
import {
  HomePage,
  NotFoundPage,
  PrivacyPage,
  RumoursPage,
  SettingsPage,
  SignInPage,
} from '@/pages';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Every page in the app. Sign in and Privacy are public. Signed-in pages sit inside ProtectedRoute
 * and MainLayout.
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
          { path: PATHS.rumours, element: <RumoursPage /> },
          { path: PATHS.settings, element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

/** The app's router, built from `routes`. */
export const router = createBrowserRouter(routes);
