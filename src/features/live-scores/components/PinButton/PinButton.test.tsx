import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PinButton } from './PinButton';

describe('PinButton', () => {
  it('offers to pin an unpinned match', async () => {
    const onClick = vi.fn();
    render(<PinButton pinned={false} matchName="Aston Villa v Man City" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Pin Aston Villa v Man City' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('offers to unpin a pinned match', () => {
    render(<PinButton pinned matchName="Liverpool v Chelsea" onClick={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Unpin Liverpool v Chelsea' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
