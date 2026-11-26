import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClubCrest } from './ClubCrest';

describe('ClubCrest', () => {
  it('shows the code and stays out of the accessibility tree', () => {
    const { container } = render(<ClubCrest code="LI" kind="club" tone="red" />);
    const crest = container.firstElementChild;
    expect(crest).toHaveTextContent('LI');
    expect(crest).toHaveAttribute('aria-hidden', 'true');
  });
});
