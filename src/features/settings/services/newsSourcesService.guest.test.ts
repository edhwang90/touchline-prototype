import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { newsSourcesService } from './newsSourcesService';

// Mocks off: a guest's catalog comes from Supabase, which may not have any default sources yet.
vi.mock('@/config/env', () => ({ env: { useMocks: false } }));

const db = vi.hoisted(() => ({ tables: { news_sources: [] as unknown[] } }));
vi.mock('@/lib/supabase', async () => {
  const { createFakeSupabase } = await import('@/test/fakeSupabase');
  return { supabase: createFakeSupabase(db.tables).supabase };
});

const catalogRow = (id: string, isDefault: boolean) => ({
  id,
  name: id,
  kind: 'Blog',
  url: `https://${id}.example/rss`,
  covers: [],
  default_rating: 3,
  is_default: isDefault,
  suggestion_reason: null,
  stories_this_month: null,
  created_at: '2026-11-01T00:00:00Z',
});

const listed = async () =>
  (await newsSourcesService.getSources()).filter((s) => s.addedAt).map((s) => s.id);

describe('newsSourcesService for a guest, with mocks off', () => {
  it('gives a guest who came before the catalog had defaults those defaults later', async () => {
    guestSession.start();
    db.tables.news_sources = [catalogRow('ns-early', false)];
    expect(await listed()).toEqual([]);

    db.tables.news_sources = [catalogRow('ns-early', false), catalogRow('ns-default', true)];
    expect(await listed()).toEqual(['ns-default']);
  });
});
