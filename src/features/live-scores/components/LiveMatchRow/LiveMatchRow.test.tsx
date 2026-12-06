import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { panelMatch } from '../../mocks/fixtures';
import { LiveMatchRow } from './LiveMatchRow';

const renderRow = (id: string, onTogglePin = vi.fn()) =>
  render(
    <ul>
      <LiveMatchRow match={panelMatch(id)} onTogglePin={onTogglePin} />
    </ul>,
  );

describe('LiveMatchRow', () => {
  it('reads the full team names to screen readers', () => {
    renderRow('m-avl-mci');
    expect(screen.getByText('Aston Villa 0–0 Man City')).toBeInTheDocument();
    expect(screen.getByText('52′')).toBeInTheDocument();
  });

  it('links the match to its Google results in a new tab', () => {
    renderRow('m-avl-mci');
    const link = screen.getByRole('link', { name: /^Aston Villa 0–0 Man City/ });
    expect(link).toHaveAttribute('href', 'https://www.google.com/search?q=Aston+Villa+vs+Man+City');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('shows HT at half time', () => {
    renderRow('m-new-tot');
    expect(screen.getByText('HT')).toBeInTheDocument();
  });

  it('pins', async () => {
    const onTogglePin = vi.fn();
    renderRow('m-avl-mci', onTogglePin);
    await userEvent.click(screen.getByRole('button', { name: 'Pin Aston Villa v Man City' }));
    expect(onTogglePin).toHaveBeenCalledOnce();
  });
});
