import { type SettingsList, useSettingsStore } from '@/store';

/** Rows per page in every Settings list. */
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
export const paginate = (total: number, page: number): Pagination => {
  const pageCount = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(Math.max(page, 0), pageCount - 1);
  const start = current * PER_PAGE;
  return {
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(total, start + PER_PAGE),
    total,
  };
};

/** Pages a Settings list five at a time. The page is kept in the settings store. */
export const usePager = <T>(list: SettingsList, rows: T[]) => {
  const page = useSettingsStore((state) => state.pages[list]);
  const setPage = useSettingsStore((state) => state.setPage);
  const pagination = paginate(rows.length, page);
  const start = pagination.page * PER_PAGE;

  return {
    pagination,
    rows: rows.slice(start, start + PER_PAGE),
    setPage: (next: number) => setPage(list, next),
  };
};
