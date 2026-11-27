import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Chip } from './Chip';

describe('Chip', () => {
  it('shows "+ label · detail" and adds on click', async () => {
    const onClick = vi.fn();
    render(
      <Chip
        label="Regional paper"
        detail="Covers Liverpool"
        aria-label="Add Regional paper as a news source"
        onClick={onClick}
      />,
    );
    const chip = screen.getByRole('button', { name: 'Add Regional paper as a news source' });
    expect(chip).toHaveTextContent('+ Regional paper · Covers Liverpool');
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('can be just a name', () => {
    render(<Chip label="Chelsea" />);
    expect(screen.getByRole('button', { name: '+ Chelsea' })).toHaveAttribute('type', 'button');
  });
});
