import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/test/renderWithProviders';
import { authService } from '../services/authService';
import { useSignOut } from './useSignOut';

describe('useSignOut', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('signs out and drops the cached data of whoever was signed in', async () => {
    const signOut = vi.spyOn(authService, 'signOut').mockResolvedValue();
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['following'], ['Liverpool']);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.signOut();

    await waitFor(() => expect(queryClient.getQueryData(['following'])).toBeUndefined());
    expect(signOut).toHaveBeenCalledOnce();
  });

  it('keeps the cache and says why when signing out fails', async () => {
    vi.spyOn(authService, 'signOut').mockRejectedValue(new Error('Network error'));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['following'], ['Liverpool']);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.signOut();

    await waitFor(() => expect(result.current.error).toBe('Network error'));
    expect(queryClient.getQueryData(['following'])).toEqual(['Liverpool']);
  });
});
