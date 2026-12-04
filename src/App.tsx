import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { Toaster } from 'sonner';
import { useApplyTheme, useResolvedTheme } from '@/hooks';
import { queryClient } from '@/lib/queryClient';
import { router } from '@/routes';

/**
 * The app root: server-state provider, theme, routes, and the toasts that confirm each change,
 * coloured by outcome (globals.scss).
 */
export const App = () => {
  useApplyTheme();
  const theme = useResolvedTheme();

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster theme={theme} position="top-right" closeButton richColors />
    </QueryClientProvider>
  );
};
