import { QueryClient } from '@tanstack/react-query';

/** The app's TanStack Query client. Tests create their own (see src/test). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
