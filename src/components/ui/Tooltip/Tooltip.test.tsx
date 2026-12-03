import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  it('shows its children while the trigger is hovered, and describes it', async () => {
    render(
      <Tooltip trigger={<span>Eye</span>}>
        Double-click for <strong>exclusive</strong> filter
      </Tooltip>,
    );
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await userEvent.hover(screen.getByText('Eye'));
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Double-click for exclusive filter');
    expect(tooltip.querySelector('strong')).toHaveTextContent('exclusive');
    expect(screen.getByText('Eye')).toHaveAttribute('aria-describedby', tooltip.id);

    await userEvent.unhover(screen.getByText('Eye'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows on keyboard focus, and closes on Escape', async () => {
    render(<Tooltip trigger={<button type="button">Info</button>}>More about this</Tooltip>);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Info' })).toHaveAccessibleDescription(
      'More about this',
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('lines up with the trigger’s middle, or its right edge', async () => {
    const { rerender } = render(<Tooltip trigger={<span>A</span>}>Tip</Tooltip>);
    await userEvent.hover(screen.getByText('A'));
    expect(screen.getByRole('tooltip')).toHaveClass('tooltip-bubble-center');
    rerender(
      <Tooltip trigger={<span>A</span>} align="end">
        Tip
      </Tooltip>,
    );
    expect(screen.getByRole('tooltip')).toHaveClass('tooltip-bubble-end');
  });
});
