import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { panelMatch } from '../../mocks/fixtures';
import { LiveMatchCard } from './LiveMatchCard';

describe('LiveMatchCard', () => {
  it('shows the teams, score, minute and latest event', () => {
    render(<LiveMatchCard match={panelMatch('m-rma-sev')} onTogglePin={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Real Madrid v Sevilla' });
    expect(within(card).getByText('La Liga · Matchday 14')).toBeInTheDocument();
    expect(within(card).getByText('67′')).toBeInTheDocument();
    expect(within(card).getByText('2')).toBeInTheDocument();
    expect(within(card).getByText('61′ Goal · Real Madrid')).toBeInTheDocument();
    expect(within(card).getByRole('img', { name: '67′ played, goals marked' })).toBeInTheDocument();
  });

  it('unpins', async () => {
    const onTogglePin = vi.fn();
    render(<LiveMatchCard match={panelMatch('m-liv-che')} onTogglePin={onTogglePin} />);
    await userEvent.click(screen.getByRole('button', { name: 'Unpin Liverpool v Chelsea' }));
    expect(onTogglePin).toHaveBeenCalledOnce();
  });
});
