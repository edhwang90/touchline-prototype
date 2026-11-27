import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import type { FakeQuery } from '@/test/fakeSupabase';
import { summarizeThread } from '../hooks/useRumourTracker';
import { rumoursService } from './rumoursService';

// Mocks off: a guest's rumours come from Supabase's shared tables.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const db = vi.hoisted(() => ({ queries: [] as FakeQuery[] }));
vi.mock('@/lib/supabase', async () => {
  const { createFakeSupabase } = await import('@/test/fakeSupabase');
  const sources = await import('@/features/settings/mocks/newsSources.json');
  const threads = await import('../mocks/rumourThreads.json');
  const fake = createFakeSupabase({
    news_sources: sources.default,
    rumour_threads: threads.default,
  });
  db.queries = fake.queries;
  return { supabase: fake.supabase };
});

describe('rumoursService for a guest, with mocks off', () => {
  it('reads threads with their table reports and rates them by the guest’s list', async () => {
    guestSession.start();
    // Only the blog, switched off at 5 stars. Every other source is at its catalog default.
    localStorage.setItem(
      'touchline.guest.sources',
      JSON.stringify([
        { source_id: 'ns-blog', enabled: false, rating: 5, added_at: '2026-11-28T10:00:00Z' },
      ]),
    );

    const thread = (await rumoursService.getThreads()).find((t) => t.id === 'rt-winger');
    if (!thread) throw new Error('No rt-winger');

    expect(db.queries.find((q) => q.table === 'rumour_threads')?.calls).toEqual([
      ['select', '*, rumour_reports(*)'],
    ]);
    // 3.6 with the blog at 5 stars, against 2.4 at its default 2 (see rumoursService.test.ts).
    expect(thread.reports).toHaveLength(5);
    expect(summarizeThread(thread, new Date('2026-11-28T17:21:00Z')).confidence).toBe(3.6);
  });
});
