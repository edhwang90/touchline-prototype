import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FollowingRail, type FollowingRailItem, type FollowingRailProps } from './FollowingRail';

const items: FollowingRailItem[] = [
  { name: 'Liverpool', crest: { code: 'LI', kind: 'club' }, showing: true },
  { name: 'Premier League', crest: { code: 'PL', kind: 'league' }, showing: false },
];

const renderRail = (props: Partial<FollowingRailProps> = {}) => {
  const all: FollowingRailProps = {
    items,
    allShowing: false,
    onToggle: vi.fn(),
    onToggleAll: vi.fn(),
    onSolo: vi.fn(),
    onAddClick: vi.fn(),
    ...props,
  };
  render(<FollowingRail {...all} />);
  return all;
};

describe('FollowingRail', () => {
  it('lists Everything first, then each follow, pressed while it shows in the feed', () => {
    renderRail();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'ALLEverything',
      'LILiverpool',
      'PLPremier League',
    ]);
    expect(screen.getByRole('button', { name: 'Liverpool' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Liverpool' })).toHaveAttribute(
      'title',
      'Showing in your feed',
    );
    expect(screen.getByRole('button', { name: 'Premier League' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Premier League' })).toHaveAttribute(
      'title',
      'Hidden from your feed',
    );
    // Not everything shows, so Everything is off.
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('shows or hides each club and league, and Everything toggles them all', async () => {
    const props = renderRail({ allShowing: true });
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Premier League' }));
    await userEvent.click(screen.getByRole('button', { name: 'Liverpool' }));
    await userEvent.click(screen.getByRole('button', { name: 'Everything' }));
    expect(props.onToggle).toHaveBeenNthCalledWith(1, 'Premier League');
    expect(props.onToggle).toHaveBeenNthCalledWith(2, 'Liverpool');
    expect(props.onToggleAll).toHaveBeenCalledOnce();
  });

  it('shows only the club or league double-clicked', async () => {
    const props = renderRail();
    const eye = (name: string) =>
      screen.getByRole('button', { name }).querySelector('.following-rail-eye svg')!;
    const hint = 'Double-click for exclusive filter';
    // Hovering a club's or league's eye explains the double-click; Everything has none.
    await userEvent.hover(eye('Premier League'));
    expect(screen.getByText(hint)).toBeInTheDocument();
    await userEvent.unhover(eye('Premier League'));
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    await userEvent.hover(eye('Everything'));
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Premier League' }));
    // The first click toggles as usual; the second, counted 2, shows only that one.
    expect(props.onToggle).toHaveBeenCalledOnce();
    expect(props.onSolo).toHaveBeenCalledOnce();
    expect(props.onSolo).toHaveBeenCalledWith('Premier League');
  });

  it('tags a just-followed club NEW', () => {
    renderRail({
      items: [
        ...items,
        { name: 'Napoli', crest: { code: 'NA', kind: 'club' }, isNew: true, showing: true },
      ],
    });
    expect(screen.getByRole('button', { name: 'Napoli New' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Liverpool' })).toBeInTheDocument();
  });

  it('opens the Follow modal', async () => {
    const props = renderRail();
    await userEvent.click(screen.getByRole('button', { name: 'Follow a club or league' }));
    expect(props.onAddClick).toHaveBeenCalledOnce();
  });
});
