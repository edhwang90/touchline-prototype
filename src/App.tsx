import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { useApplyTheme } from '@/hooks';
import { queryClient } from '@/lib/queryClient';
import { router } from '@/routes';

/** The app root: server-state provider, theme, and routes. */
export const App = () => {
  useApplyTheme();

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};
