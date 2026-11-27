import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './Switch';

describe('Switch', () => {
  it('is a named switch that says whether it is on', () => {
    render(<Switch label="Turn off Beat reporter" checked onChange={vi.fn()} />);
    expect(screen.getByRole('switch', { name: 'Turn off Beat reporter' })).toBeChecked();
  });

  it('asks for the opposite state when pressed', async () => {
    const onChange = vi.fn();
    render(<Switch label="Turn on Aggregator" checked={false} onChange={onChange} />);
    const toggle = screen.getByRole('switch', { name: 'Turn on Aggregator' });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('works from the keyboard', async () => {
    const onChange = vi.fn();
    render(<Switch label="Turn off Beat reporter" checked onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
