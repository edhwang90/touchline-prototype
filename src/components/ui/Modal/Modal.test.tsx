import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  it('shows a labelled dialog with its content when open', () => {
    render(
      <Modal open onClose={vi.fn()} title="Follow a club or league" description="Search.">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Follow a club or league' })).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('renders nothing visible when closed', () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="Hidden">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Body')).not.toBeInTheDocument();
  });

  it('closes from the close button', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Title">
        <p>Body</p>
      </Modal>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('focuses an autoFocus field only once the dialog is open, so the focus sticks', () => {
    const openWhenFocused: boolean[] = [];
    render(
      <Modal open onClose={vi.fn()} title="Title">
        <input
          aria-label="Field"
          autoFocus
          onFocus={(event) =>
            openWhenFocused.push(Boolean(event.currentTarget.closest('dialog')?.open))
          }
        />
      </Modal>,
    );
    expect(screen.getByRole('textbox', { name: 'Field' })).toHaveFocus();
    expect(openWhenFocused).toEqual([true]);
  });
});
