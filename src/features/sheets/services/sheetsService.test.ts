import { describe, expect, it } from 'vitest';
import { sheetSchema } from '../schemas/sheet.schema';
import { describeGoogleError, sheetsService, toSheet } from './sheetsService';

describe('sheetsService', () => {
  it('reads the mock feedback sheet on mocks', async () => {
    const sheet = await sheetsService.getFeedback();
    expect(sheet.columns[2]).toBe('Submitted at');
    expect(sheet.rows).toHaveLength(14);
  });

  it('refuses a sheet whose rows don’t have a cell per column', () => {
    expect(sheetSchema.safeParse({ columns: ['A', 'B'], rows: [['only one']] }).success).toBe(
      false,
    );
  });
});

describe('toSheet', () => {
  it('pads short rows to the header and drops blank rows', () => {
    expect(
      toSheet({
        values: [
          ['Submitted at', 'Rating', 'Tell us more'],
          ['2026-11-28 10:00:00', '5'],
          [],
          ['', ' '],
          ['2026-11-27 09:00:00', '4', 'Nice'],
        ],
      }),
    ).toEqual({
      columns: ['Submitted at', 'Rating', 'Tell us more'],
      rows: [
        ['2026-11-28 10:00:00', '5', ''],
        ['2026-11-27 09:00:00', '4', 'Nice'],
      ],
    });
  });

  it('reads an empty sheet, which has no values, as no columns or rows', () => {
    expect(toSheet({})).toEqual({ columns: [], rows: [] });
  });

  it('widens every row to the widest one, as trimmed text', () => {
    expect(toSheet({ values: [['A'], [' x ', 2, null]] })).toEqual({
      columns: ['A', '', ''],
      rows: [['x', '2', '']],
    });
  });
});

describe('describeGoogleError', () => {
  it('says what to check for each refusal', () => {
    expect(describeGoogleError(404)).toBe(
      'Google Sheets answered 404. Check app_settings.feedback_sheet_id.',
    );
    expect(describeGoogleError(500)).toBe('Google Sheets answered 500. Try again in a minute.');
  });
});
