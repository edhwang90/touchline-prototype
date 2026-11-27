import './Pager.scss';

/** Props for Pager. */
export interface PagerProps {
  /** Accessible name of the pager, e.g. "News source pages". */
  label: string;
  /** The current page, 0-based. */
  page: number;
  pageCount: number;
  /** 1-based position of the first row shown, or 0 when there are none. */
  from: number;
  /** 1-based position of the last row shown. */
  to: number;
  total: number;
  /** Called with the 0-based page to show. */
  onPageChange: (page: number) => void;
}

/** "Showing 1–5 of 8", then Prev, the page numbers and Next. The ends switch off at the first and last page. */
export const Pager = ({ label, page, pageCount, from, to, total, onPageChange }: PagerProps) => {
  return (
    <nav aria-label={label} className="pager">
      <span>
        Showing {from}–{to} of {total}
      </span>
      <span className="pager-buttons">
        <button
          type="button"
          className="pager-button"
          aria-label="Previous page"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
        >
          ‹ Prev
        </button>
        {Array.from({ length: pageCount }, (_, n) => (
          <button
            key={n}
            type="button"
            className={n === page ? 'pager-button pager-button-current' : 'pager-button'}
            aria-label={`Page ${n + 1}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onPageChange(n)}
          >
            {n + 1}
          </button>
        ))}
        <button
          type="button"
          className="pager-button"
          aria-label="Next page"
          disabled={page >= pageCount - 1}
          onClick={() => onPageChange(page + 1)}
        >
          Next ›
        </button>
      </span>
    </nav>
  );
};
