import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sheetsService } from './sheetsService';

// Mocks off: the sheet ID from app_settings, then the Google Sheets API with the browser key.
const config = vi.hoisted(() => ({ googleSheetsKey: 'test-key' as string | null }));
vi.mock('@/config/env', () => ({
  env: {
    useMocks: false,
    get googleSheetsKey() {
      return config.googleSheetsKey;
    },
  },
}));

const db = vi.hoisted(() => ({ settings: [] as unknown[] }));
vi.mock('@/lib/supabase', async () => {
  const { createFakeSupabase } = await import('@/test/fakeSupabase');
  return {
    get supabase() {
      return createFakeSupabase({ app_settings: db.settings }).supabase;
    },
  };
});

const googleAnswers = (status: number, body: unknown) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

describe('sheetsService for the admin, with mocks off', () => {
  beforeEach(() => {
    config.googleSheetsKey = 'test-key';
    db.settings = [{ feedback_sheet_id: 'sheet-123' }];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the first tab of the sheet app_settings names, with the browser key', async () => {
    const fetch = googleAnswers(200, {
      values: [
        ['Submitted at', 'Tell us more'],
        ['2026-11-28 10:00:00', 'Love it'],
      ],
    });
    await expect(sheetsService.getFeedback()).resolves.toEqual({
      columns: ['Submitted at', 'Tell us more'],
      rows: [['2026-11-28 10:00:00', 'Love it']],
    });
    const url = new URL(String(fetch.mock.calls[0]?.[0]));
    expect(decodeURIComponent(url.pathname)).toBe('/v4/spreadsheets/sheet-123/values/A:ZZ');
    expect(url.searchParams.get('key')).toBe('test-key');
  });

  it('says what to check when Google refuses', async () => {
    googleAnswers(403, { error: { code: 403, status: 'PERMISSION_DENIED' } });
    await expect(sheetsService.getFeedback()).rejects.toThrow(
      'Google Sheets answered 403. Share the sheet as "Anyone with the link can view"',
    );
  });

  it('asks for the key, then the sheet ID, before calling Google', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    config.googleSheetsKey = null;
    await expect(sheetsService.getFeedback()).rejects.toThrow('Set VITE_GOOGLESHEETS_KEY');
    config.googleSheetsKey = 'test-key';
    db.settings = [{ feedback_sheet_id: null }];
    await expect(sheetsService.getFeedback()).rejects.toThrow('Set app_settings.feedback_sheet_id');
    // Anyone but the admin reads no app_settings row at all.
    db.settings = [];
    await expect(sheetsService.getFeedback()).rejects.toThrow('Set app_settings.feedback_sheet_id');
    expect(fetch).not.toHaveBeenCalled();
  });
});
