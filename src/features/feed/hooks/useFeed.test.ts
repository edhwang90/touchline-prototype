import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { useFeed } from './useFeed';

describe('useFeed', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all' });
  });

  it('loads the first page of stories', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.stories).toHaveLength(10);
    expect(result.current.total).toBe(21);
    expect(result.current.hasMore).toBe(true);
  });

  it('loads more until everything is shown', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(20));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(21));
    expect(result.current.hasMore).toBe(false);
  });

  it('only returns stories of the selected type', async () => {
    useFeedFiltersStore.setState({ type: 'rumour' });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.total).toBe(6);
    expect(result.current.stories.every((story) => story.type === 'rumour')).toBe(true);
  });
});
