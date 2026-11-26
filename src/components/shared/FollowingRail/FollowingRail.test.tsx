import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FollowingRail, type FollowingRailItem } from './FollowingRail';

const items: FollowingRailItem[] = [
  { name: 'Liverpool', crest: { code: 'LI', kind: 'club', tone: 'red' } },
  { name: 'Premier League', crest: { code: 'PL', kind: 'league', tone: 'accent' } },
];

describe('FollowingRail', () => {
  it('lists Everything first, then each follow, and marks the current one', () => {
    render(<FollowingRail items={items} selected={null} onSelect={vi.fn()} onAddClick={vi.fn()} />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'ALLEverything',
      'LILiverpool',
      'PLPremier League',
    ]);
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('selects a club, and Everything selects null', async () => {
    const onSelect = vi.fn();
    render(
      <FollowingRail items={items} selected="Liverpool" onSelect={onSelect} onAddClick={vi.fn()} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Premier League' }));
    await userEvent.click(screen.getByRole('button', { name: 'Everything' }));
    expect(onSelect.mock.calls).toEqual([['Premier League'], [null]]);
  });

  it('tags a just-followed club NEW', () => {
    const withNew = [...items, { name: 'Napoli', crest: items[0]!.crest, isNew: true }];
    render(
      <FollowingRail items={withNew} selected={null} onSelect={vi.fn()} onAddClick={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Napoli New' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Liverpool' })).toBeInTheDocument();
  });

  it('opens the Follow modal', async () => {
    const onAddClick = vi.fn();
    render(
      <FollowingRail items={items} selected={null} onSelect={vi.fn()} onAddClick={onAddClick} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Follow a club or league' }));
    expect(onAddClick).toHaveBeenCalledOnce();
  });
});
