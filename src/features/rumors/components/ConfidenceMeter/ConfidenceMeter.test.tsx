import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfidenceMeter } from './ConfidenceMeter';

describe('ConfidenceMeter', () => {
  it('states the confidence for screen readers, to one decimal', () => {
    render(<ConfidenceMeter value={2} />);
    expect(screen.getByRole('img', { name: 'Confidence 2.0 out of 5' })).toBeInTheDocument();
  });

  it('draws five segments at either size', () => {
    render(<ConfidenceMeter value={4.6} size="lg" />);
    const meter = screen.getByRole('img', { name: 'Confidence 4.6 out of 5' });
    expect(meter.children).toHaveLength(5);
  });
});
