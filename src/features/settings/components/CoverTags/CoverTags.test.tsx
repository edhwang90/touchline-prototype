import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CoverTags } from './CoverTags';

describe('CoverTags', () => {
  it('names each club or league, with or without a crest', () => {
    const { container } = render(
      <p>
        <CoverTags
          tags={[
            { name: 'Liverpool', crest: { code: 'LI', kind: 'club', tone: 'red' } },
            { name: 'Elsewhere FC', crest: null },
          ]}
        />
      </p>,
    );
    expect(container).toHaveTextContent('LILiverpoolElsewhere FC');
    expect(screen.getByText('Elsewhere FC')).toBeInTheDocument();
  });

  it('renders nothing for no tags', () => {
    const { container } = render(<CoverTags tags={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
