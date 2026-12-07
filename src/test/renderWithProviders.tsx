import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { Toaster } from 'sonner';

/** A QueryClient for one test: no retries, so errors surface straight away. */
export const createTestQueryClient = (): QueryClient => {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
};

/** A wrapper for `renderHook` with a fresh QueryClient and a router on `route` (default "/"). */
export const createQueryWrapper = (route = '/') => {
  const queryClient = createTestQueryClient();
  const QueryWrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
  return QueryWrapper;
};

/** Options for renderWithProviders. */
export interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  /** The URL the router starts on. Defaults to "/". */
  route?: string;
}

/** Renders UI the way the app does: inside a fresh QueryClient and a router, with the toaster. */
export const renderWithProviders = (
  ui: ReactElement,
  { route = '/', ...options }: RenderWithProvidersOptions = {},
) => {
  const queryClient = createTestQueryClient();
  const Wrapper = ({ children }: { children: ReactNode }) => {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        <Toaster />
      </QueryClientProvider>
    );
  };
  return { queryClient, ...render(ui, { wrapper: Wrapper, ...options }) };
};
