import type { z } from 'zod';
import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import mockFeedback from '../mocks/feedback.json';
import { feedbackSettingsSchema, sheetSchema, sheetValuesSchema } from '../schemas/sheet.schema';
import type { Sheet } from '../types/sheets.types';

// The first tab, columns A to ZZ. Tally writes every response to the first tab.
const FEEDBACK_RANGE = 'A:ZZ';

const GOOGLE_HINTS: Record<number, string> = {
  400: 'Check VITE_GOOGLESHEETS_KEY.',
  403: 'Share the sheet as "Anyone with the link can view", and allow the key to call the Google Sheets API from this site.',
  404: 'Check app_settings.feedback_sheet_id.',
};

/** What to tell the admin when Google refuses: the status, and what to check. */
export const describeGoogleError = (status: number): string =>
  `Google Sheets answered ${status}. ${GOOGLE_HINTS[status] ?? 'Try again in a minute.'}`;

/**
 * Turns a Sheets API answer into the sheet: trimmed text cells, every row padded to the widest
 * one (Google leaves out trailing empty cells), and blank rows dropped.
 */
export const toSheet = ({ values = [] }: z.infer<typeof sheetValuesSchema>): Sheet => {
  const grid = values.map((row) => row.map((cell) => String(cell ?? '').trim()));
  const [header = [], ...rest] = grid;
  const rows = rest.filter((row) => row.some((cell) => cell !== ''));
  const width = rows.reduce((widest, row) => Math.max(widest, row.length), header.length);
  const pad = (row: string[]) => Array.from({ length: width }, (_, i) => row[i] ?? '');
  return { columns: pad(header), rows: rows.map(pad) };
};

/**
 * Reads the feedback Google Sheet straight from the Google Sheets API with the browser key. The
 * sheet's ID comes from app_settings, which only the admin can read.
 */
export const sheetsService = {
  /** The feedback sheet's header row and responses. Only the admin can read its ID. */
  async getFeedback(): Promise<Sheet> {
    if (env.useMocks) return sheetSchema.parse(mockFeedback);
    if (!env.googleSheetsKey) {
      throw new Error('Set VITE_GOOGLESHEETS_KEY to read the feedback sheet.');
    }

    const { data, error } = await supabase.from('app_settings').select('feedback_sheet_id');
    if (error) throw new Error(error.message);
    const sheetId = feedbackSettingsSchema.parse(data)[0]?.feedback_sheet_id;
    if (!sheetId) throw new Error('Set app_settings.feedback_sheet_id to the sheet’s ID.');

    const url = new URL(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(FEEDBACK_RANGE)}`,
    );
    url.searchParams.set('key', env.googleSheetsKey);
    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      throw new Error('Couldn’t reach Google Sheets. Try again.');
    }
    if (!res.ok) throw new Error(describeGoogleError(res.status));
    return toSheet(sheetValuesSchema.parse(await res.json()));
  },
};
