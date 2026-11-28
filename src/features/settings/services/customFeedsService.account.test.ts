import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { api } from '@/lib/axios';
import { customFeedsService } from './customFeedsService';

// Mocks off: the signed-in account's feeds, and read-feed through axios.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: { session: auth.userId ? { user: { id: auth.userId } } : null },
        }),
    },
  },
}));

vi.mock('@/lib/axios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/axios')>()),
  api: { post: vi.fn() },
}));

const NEW_FEED = { url: 'https://feeds.example.com/rss', name: 'Example feed', rating: 3 };

describe('customFeedsService for an account, with mocks off', () => {
  beforeEach(() => {
    auth.userId = 'user-1';
  });

  it('keeps each account’s feeds in this browser under its own user id', async () => {
    const feed = await customFeedsService.add(NEW_FEED);
    expect(JSON.parse(localStorage.getItem('touchline.account.user-1.feeds') ?? 'null')).toEqual([
      feed,
    ]);
    expect(await customFeedsService.list()).toEqual([feed]);

    auth.userId = 'user-2';
    expect(await customFeedsService.list()).toEqual([]);

    auth.userId = null;
    await expect(customFeedsService.add(NEW_FEED)).rejects.toThrow(
      'Sign in to keep your own feeds.',
    );
  });

  it('reads an account’s feeds that no longer parse as none', async () => {
    localStorage.setItem('touchline.account.user-1.feeds', '[{"id":"custom:1"}]');
    expect(await customFeedsService.list()).toEqual([]);
  });

  it('keeps a guest’s feeds with the rest of the guest’s data, not under an account', async () => {
    guestSession.start();
    const feed = await customFeedsService.add(NEW_FEED);
    expect(JSON.parse(localStorage.getItem('touchline.guest.feeds') ?? 'null')).toEqual([feed]);
    expect(localStorage.getItem('touchline.account.user-1.feeds')).toBeNull();
  });

  it('checks a feed through read-feed, and passes on its error message', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        title: 'Example feed',
        stories: [
          {
            published_at: '2026-11-28T08:00:34.000Z',
            type: 'rumour',
            headline: 'Liverpool track a winger',
            url: 'https://feeds.example.com/winger',
            club: 'Liverpool',
            competition: 'Premier League',
          },
        ],
        skipped: { no_link: 0, no_title: 0, too_old: 5, untagged: 7 },
      },
    });
    expect(await customFeedsService.check(NEW_FEED.url)).toEqual({
      title: 'Example feed',
      stories: [
        {
          publishedAt: '2026-11-28T08:00:34.000Z',
          type: 'rumour',
          headline: 'Liverpool track a winger',
          url: 'https://feeds.example.com/winger',
          club: 'Liverpool',
          competition: 'Premier League',
        },
      ],
      skipped: { untagged: 7 },
    });
    expect(api.post).toHaveBeenCalledWith('read-feed', { url: NEW_FEED.url });

    const response = { status: 403, data: { error: "That address isn't allowed." } };
    vi.mocked(api.post).mockRejectedValueOnce(
      new AxiosError(
        'Request failed',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        response as AxiosResponse,
      ),
    );
    await expect(customFeedsService.check('http://127.0.0.1/')).rejects.toThrow(
      "That address isn't allowed.",
    );
  });
});
