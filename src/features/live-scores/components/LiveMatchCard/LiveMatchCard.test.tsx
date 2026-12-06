import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { panelMatch } from '../../mocks/fixtures';
import { LiveMatchCard } from './LiveMatchCard';

describe('LiveMatchCard', () => {
  it('shows the teams, score and minute, without goal times', () => {
    render(<LiveMatchCard match={panelMatch('m-rma-sev')} onTogglePin={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Real Madrid v Sevilla' });
    expect(within(card).getByText('La Liga · Matchday 14')).toBeInTheDocument();
    expect(within(card).getByText('67′')).toBeInTheDocument();
    expect(within(card).getByText('2')).toBeInTheDocument();
    expect(within(card).queryByText('61′ Goal · Real Madrid')).not.toBeInTheDocument();
    expect(within(card).queryByRole('img')).not.toBeInTheDocument();
  });

  it('links the teams to the match’s Google results in a new tab', () => {
    render(<LiveMatchCard match={panelMatch('m-rma-sev')} onTogglePin={vi.fn()} />);
    const link = screen.getByRole('link', { name: /^Real Madrid .*Sevilla .*new tab/ });
    expect(link).toHaveAttribute('href', 'https://www.google.com/search?q=Real+Madrid+vs+Sevilla');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('unpins', async () => {
    const onTogglePin = vi.fn();
    render(<LiveMatchCard match={panelMatch('m-liv-che')} onTogglePin={onTogglePin} />);
    await userEvent.click(screen.getByRole('button', { name: 'Unpin Liverpool v Chelsea' }));
    expect(onTogglePin).toHaveBeenCalledOnce();
  });
});
