import { type SettingsList, useSettingsStore } from '@/store';

/** Rows per page in a Settings list that doesn't ask for another number. */
export const PER_PAGE = 5;

/** Where the current page sits in a list. */
export interface Pagination {
  /** 0-based, and never past the last page. */
  page: number;
  /** At least 1, so an empty list still shows page 1. */
  pageCount: number;
  /** 1-based position of the first row shown, or 0 for an empty list. */
  from: number;
  /** 1-based position of the last row shown. */
  to: number;
  total: number;
}

/**
 * Works out the page to show. A page past the end, left behind when the list shrank,
 * shows the last page instead.
 */
export const paginate = (total: number, page: number, perPage = PER_PAGE): Pagination => {
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(page, 0), pageCount - 1);
  const start = current * perPage;
  return {
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(total, start + perPage),
    total,
  };
};

/**
 * Pages a Settings list, five rows at a time unless `perPage` says otherwise. The page is kept in
 * the settings store.
 */
export const usePager = <T>(list: SettingsList, rows: T[], perPage = PER_PAGE) => {
  const page = useSettingsStore((state) => state.pages[list]);
  const setPage = useSettingsStore((state) => state.setPage);
  const pagination = paginate(rows.length, page, perPage);
  const start = pagination.page * perPage;

  return {
    pagination,
    rows: rows.slice(start, start + perPage),
    setPage: (next: number) => setPage(list, next),
  };
};
