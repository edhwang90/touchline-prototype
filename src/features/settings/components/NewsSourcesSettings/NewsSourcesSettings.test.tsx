import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { NewsSourcesState, SourceRow } from '../../hooks/useNewsSources';
import { newsSourceFixtures } from '../../mocks/fixtures';
import { NewsSourcesSettings } from './NewsSourcesSettings';

const [official, , , , , , , aggregator] = newsSourceFixtures;
const rows: SourceRow[] = [
  {
    ...official!,
    label: 'Official site (Liverpool)',
    activity: '23 this month',
    tags: [{ name: 'Liverpool', crest: { code: 'LI', kind: 'club', tone: 'red' } }],
  },
  { ...aggregator!, label: 'Aggregator', activity: 'Paused', tags: [] },
];
const regional = newsSourceFixtures.find((s) => s.id === 'ns-regional')!;

const makeSources = (overrides: Partial<NewsSourcesState> = {}): NewsSourcesState => ({
  status: 'ready',
  retry: vi.fn(),
  pagination: { page: 0, pageCount: 2, from: 1, to: 5, total: 8 },
  setPage: vi.fn(),
  sources: rows,
  suggestions: [regional],
  setEnabled: vi.fn(),
  setRating: vi.fn(),
  remove: vi.fn(),
  add: vi.fn(),
  url: '',
  setUrl: vi.fn(),
  urlError: null,
  submitUrl: vi.fn(),
  canAddByUrl: true,
  ...overrides,
});

describe('NewsSourcesSettings', () => {
  it('shows each source with its switch, rating, activity and coverage', () => {
    render(<NewsSourcesSettings sources={makeSources()} />);
    const [first, second] = within(screen.getByRole('list', { name: 'News sources' })).getAllByRole(
      'listitem',
    );
    expect(first).toHaveTextContent('Official siteClubLILiverpool');
    expect(first).toHaveTextContent('https://liverpool.example/news/rss');
    expect(first).toHaveTextContent('23 this month');
    expect(
      within(first!).getByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    ).toBeChecked();
    expect(
      within(first!).getByRole('radiogroup', { name: 'Reliability for Official site (Liverpool)' }),
    ).toHaveTextContent('5/5');
    expect(within(second!).getByRole('switch', { name: 'Turn on Aggregator' })).not.toBeChecked();
    expect(second).toHaveTextContent('Paused');
  });

  it('switches, rates and removes a source', async () => {
    const sources = makeSources();
    render(<NewsSourcesSettings sources={sources} />);
    await userEvent.click(
      screen.getByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    );
    const rating = screen.getByRole('radiogroup', { name: 'Reliability for Aggregator' });
    await userEvent.click(within(rating).getByRole('radio', { name: '3 stars' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Aggregator' }));
    expect(sources.setEnabled).toHaveBeenCalledWith(rows[0], false);
    expect(sources.setRating).toHaveBeenCalledWith(rows[1], 3);
    expect(sources.remove).toHaveBeenCalledWith(rows[1]);
  });

  it('adds a suggestion', async () => {
    const sources = makeSources();
    render(<NewsSourcesSettings sources={sources} />);
    const chip = screen.getByRole('button', { name: 'Add Regional paper as a news source' });
    expect(chip).toHaveTextContent('+ Regional paper · Covers Liverpool');
    await userEvent.click(chip);
    expect(sources.add).toHaveBeenCalledWith(regional);
  });

  it('adds a pasted feed, and shows why one was refused', async () => {
    const sources = makeSources({ url: 'nope', urlError: 'Enter a feed URL.' });
    render(<NewsSourcesSettings sources={sources} />);
    const field = screen.getByRole('textbox', { name: 'RSS feed URL' });
    expect(field).toHaveAccessibleDescription('Enter a feed URL.');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    await userEvent.type(field, 's');
    expect(sources.setUrl).toHaveBeenLastCalledWith('nopes');
    await userEvent.click(screen.getByRole('button', { name: 'Add feed' }));
    expect(sources.submitUrl).toHaveBeenCalledOnce();
  });

  it('has no Add feed for a guest, who picks from the suggestions', () => {
    render(<NewsSourcesSettings sources={makeSources({ canAddByUrl: false })} />);
    expect(screen.queryByRole('textbox', { name: 'RSS feed URL' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add feed' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add Regional paper as a news source' }),
    ).toBeInTheDocument();
  });

  it('says when there are no sources', () => {
    const sources = makeSources({
      sources: [],
      pagination: { page: 0, pageCount: 1, from: 0, to: 0, total: 0 },
    });
    render(<NewsSourcesSettings sources={sources} />);
    expect(screen.getByText(/No news sources yet/)).toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <NewsSourcesSettings sources={makeSources({ status: 'loading' })} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading news sources…');
    const sources = makeSources({ status: 'error' });
    rerender(<NewsSourcesSettings sources={sources} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(sources.retry).toHaveBeenCalledOnce();
  });
});
