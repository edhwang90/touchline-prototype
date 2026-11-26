import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Tabs } from './Tabs';

const Harness = () => {
  const [value, setValue] = useState<'following' | 'all'>('following');
  return (
    <Tabs
      label="Which matches"
      value={value}
      onChange={setValue}
      tabs={[
        { value: 'following', label: 'Following', count: 4 },
        { value: 'all', label: 'All matches', count: 9 },
      ]}
    >
      <p>Panel: {value}</p>
    </Tabs>
  );
};

describe('Tabs', () => {
  it('marks the selected tab and labels the panel with it', () => {
    render(<Harness />);
    expect(screen.getByRole('tab', { name: 'Following 4' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tabpanel', { name: 'Following 4' })).toHaveTextContent(
      'Panel: following',
    );
  });

  it('switches tab on click', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('tab', { name: 'All matches 9' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel: all');
  });

  it('moves between tabs with the arrow keys', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('tab', { name: 'Following 4' }));
    await userEvent.keyboard('{ArrowRight}');
    const all = screen.getByRole('tab', { name: 'All matches 9' });
    expect(all).toHaveAttribute('aria-selected', 'true');
    expect(all).toHaveFocus();
  });
});
