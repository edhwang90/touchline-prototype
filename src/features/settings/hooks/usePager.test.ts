import { describe, expect, it } from 'vitest';
import { paginate } from './usePager';

describe('paginate', () => {
  it('shows five rows a page', () => {
    expect(paginate(8, 0)).toEqual({ page: 0, pageCount: 2, from: 1, to: 5, total: 8 });
    expect(paginate(8, 1)).toEqual({ page: 1, pageCount: 2, from: 6, to: 8, total: 8 });
  });

  it('shows another number a page when asked', () => {
    expect(paginate(15, 1, 7)).toEqual({ page: 1, pageCount: 3, from: 8, to: 14, total: 15 });
    expect(paginate(7, 0, 7)).toEqual({ page: 0, pageCount: 1, from: 1, to: 7, total: 7 });
  });

  it('keeps one page for a short or empty list', () => {
    expect(paginate(4, 0)).toEqual({ page: 0, pageCount: 1, from: 1, to: 4, total: 4 });
    expect(paginate(0, 0)).toEqual({ page: 0, pageCount: 1, from: 0, to: 0, total: 0 });
  });

  it('falls back to the last page when the list shrinks under the current one', () => {
    expect(paginate(5, 1)).toEqual({ page: 0, pageCount: 1, from: 1, to: 5, total: 5 });
    expect(paginate(11, -1).page).toBe(0);
  });
});
