import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { StarRating } from './StarRating';

const Harness = () => {
  const [value, setValue] = useState(4);
  return <StarRating label="Reliability for Beat reporter" value={value} onChange={setValue} />;
};

describe('StarRating', () => {
  it('is a named group of five star radios with the rating checked', () => {
    render(<Harness />);
    const group = screen.getByRole('radiogroup', { name: 'Reliability for Beat reporter' });
    expect(group).toHaveTextContent('4/5');
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: '4 stars' })).toBeChecked();
  });

  it('starts with every star empty when nothing is picked', () => {
    render(<StarRating label="Reliability for the new feed" value={0} onChange={() => {}} />);
    expect(screen.getByRole('radiogroup')).toHaveTextContent('–/5');
    for (const star of screen.getAllByRole('radio')) expect(star).not.toBeChecked();
  });

  it('rates on click', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('radio', { name: '1 star' }));
    expect(screen.getByRole('radio', { name: '1 star' })).toBeChecked();
    expect(screen.getByRole('radiogroup')).toHaveTextContent('1/5');
  });

  it('rates with the arrow keys', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '3 stars' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '3 stars' })).toHaveFocus();
  });
});
