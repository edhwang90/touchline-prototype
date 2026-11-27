import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pager } from './Pager';

const renderPager = (page: number, onPageChange = vi.fn()) => {
  render(
    <Pager
      label="News source pages"
      page={page}
      pageCount={2}
      from={page * 5 + 1}
      to={page === 0 ? 5 : 8}
      total={8}
      onPageChange={onPageChange}
    />,
  );
  return onPageChange;
};

describe('Pager', () => {
  it('says which rows are showing and marks the current page', () => {
    renderPager(0);
    const pager = screen.getByRole('navigation', { name: 'News source pages' });
    expect(pager).toHaveTextContent('Showing 1–5 of 8');
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Page 2' })).not.toHaveAttribute('aria-current');
  });

  it('switches off Prev on the first page and Next on the last', () => {
    renderPager(0);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });

  it('asks for the next, previous or picked page', async () => {
    const onPageChange = renderPager(1);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(onPageChange.mock.calls).toEqual([[0], [0]]);
  });
});
