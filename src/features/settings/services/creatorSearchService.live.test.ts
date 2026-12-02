import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/axios';
import appleSearch from '../mocks/appleSearch.json';
import youtubeSearch from '../mocks/youtubeSearch.json';
import { creatorSearchService } from './creatorSearchService';

// Mocks off: Apple straight from the browser, YouTube through search-youtube with axios.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));
vi.mock('@/lib/supabase', () => ({ supabase: {} }));
vi.mock('@/lib/axios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/axios')>()),
  api: { post: vi.fn() },
}));

const youtubeAnswers = (data: unknown) =>
  vi.mocked(api.post).mockResolvedValue({ data } as AxiosResponse<unknown>);
const youtubeRefuses = (status: number, error: string) =>
  vi.mocked(api.post).mockRejectedValue(
    new AxiosError('Request failed', undefined, undefined, undefined, {
      status,
      data: { error },
    } as AxiosResponse),
  );
const appleAnswers = (response: () => Response) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(response()));

describe('creatorSearchService with mocks off', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks Apple for podcasts and search-youtube for channels', async () => {
    // On the day the mock podcasts are dated against, so the same four are still active.
    vi.useFakeTimers({ now: new Date('2026-11-28T12:00:00Z'), toFake: ['Date'] });
    const apple = appleAnswers(() => Response.json(appleSearch));
    youtubeAnswers(youtubeSearch);
    const { results, failed } = await creatorSearchService.search('kop end');
    vi.useRealTimers();

    const url = new URL(String(apple.mock.calls[0]?.[0]));
    expect(`${url.origin}${url.pathname}`).toBe('https://itunes.apple.com/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      term: 'kop end',
      media: 'podcast',
      entity: 'podcast',
      limit: '50',
    });
    expect(api.post).toHaveBeenCalledWith('search-youtube', { query: 'kop end' });
    expect(results.map((r) => r.foundVia)).toEqual([
      ...Array<string>(4).fill('Apple Podcasts'),
      ...Array<string>(4).fill('YouTube'),
    ]);
    expect(failed).toEqual([]);
  });

  it('keeps the channels when Apple fails, and the podcasts when YouTube does', async () => {
    appleAnswers(() => new Response('', { status: 503 }));
    youtubeAnswers(youtubeSearch);
    const appleDown = await creatorSearchService.search('kop');
    expect(appleDown.failed).toEqual(['Apple Podcasts']);
    expect(appleDown.results).toHaveLength(4);

    appleAnswers(() => Response.json({ results: [] }));
    youtubeRefuses(503, "YouTube search has reached today's limit. Try again tomorrow.");
    expect(await creatorSearchService.search('kop')).toEqual({ results: [], failed: ['YouTube'] });
  });

  it('fails with YouTube’s message when neither answers', async () => {
    appleAnswers(() => new Response('', { status: 503 }));
    youtubeRefuses(503, "YouTube search isn't set up yet.");
    await expect(creatorSearchService.search('kop')).rejects.toThrow(
      "YouTube search isn't set up yet.",
    );
  });
});
