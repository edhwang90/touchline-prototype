import { z } from 'zod';

/** The feedback sheet: its header row, then each response with one cell per column. */
export const sheetSchema = z
  .object({
    columns: z.array(z.string()),
    rows: z.array(z.array(z.string())),
  })
  .refine((sheet) => sheet.rows.every((row) => row.length === sheet.columns.length), {
    message: 'Every row needs one cell per column',
  });

/**
 * A Google Sheets API `spreadsheets.values.get` answer. Google leaves `values` out when the range
 * is empty, and leaves out each row's trailing empty cells.
 */
export const sheetValuesSchema = z.object({
  values: z.array(z.array(z.unknown())).optional(),
});

/** `app_settings` as the admin reads it: one row, or none for anyone else (RLS). */
export const feedbackSettingsSchema = z.array(
  z.object({ feedback_sheet_id: z.string().min(1).nullable() }),
);
