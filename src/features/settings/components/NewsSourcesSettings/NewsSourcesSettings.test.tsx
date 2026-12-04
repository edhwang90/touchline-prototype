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
    origin: 'catalog',
    label: 'Official site (Liverpool)',
    kindLabel: 'Club',
    activity: '23 this month',
    tags: [{ name: 'Liverpool', crest: { code: 'LI', kind: 'club' } }],
    removable: false,
  },
  {
    ...aggregator!,
    origin: 'catalog',
    label: 'Aggregator',
    kindLabel: 'Aggregator',
    activity: 'Paused',
    tags: [],
    removable: true,
  },
  {
    origin: 'own',
    id: 'custom:1',
    url: 'https://matchday-wire.example/rss',
    name: 'Matchday Wire',
    kind: 'Blog',
    rating: 2,
    enabled: true,
    addedAt: '2026-11-28T09:00:00Z',
    label: 'Matchday Wire',
    kindLabel: 'Blog',
    activity: '',
    tags: [],
    removable: true,
  },
];
const regional = newsSourceFixtures.find((s) => s.id === 'ns-regional')!;

type AddFeed = NewsSourcesState['addFeed'];

const makeSources = (
  overrides: Partial<NewsSourcesState> = {},
  addFeed: Partial<AddFeed> = {},
): NewsSourcesState => ({
  status: 'ready',
  retry: vi.fn(),
  pagination: { page: 0, pageCount: 2, from: 1, to: 5, total: 9 },
  setPage: vi.fn(),
  sources: rows,
  suggestions: [regional],
  setEnabled: vi.fn(),
  setRating: vi.fn(),
  remove: vi.fn(),
  add: vi.fn(),
  addFeed: {
    url: '',
    setUrl: vi.fn(),
    name: '',
    setName: vi.fn(),
    kind: '',
    setKind: vi.fn(),
    rating: 3,
    setRating: vi.fn(),
    submit: vi.fn(),
    isChecking: false,
    status: '',
    error: null,
    kindError: null,
    ratingError: null,
    ...addFeed,
  },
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

  it('shows the user’s own feed with its type, the same switch and stars, and remove', async () => {
    const sources = makeSources();
    render(<NewsSourcesSettings sources={sources} />);
    const own = within(screen.getByRole('list', { name: 'News sources' })).getAllByRole(
      'listitem',
    )[2]!;
    expect(own).toHaveTextContent('Matchday WireBlog');
    expect(own).toHaveTextContent('https://matchday-wire.example/rss');

    await userEvent.click(within(own).getByRole('switch', { name: 'Turn off Matchday Wire' }));
    await userEvent.click(within(own).getByRole('radio', { name: '4 stars' }));
    await userEvent.click(within(own).getByRole('button', { name: 'Remove Matchday Wire' }));
    expect(sources.setEnabled).toHaveBeenCalledWith(rows[2], false);
    expect(sources.setRating).toHaveBeenCalledWith(rows[2], 4);
    expect(sources.remove).toHaveBeenCalledWith(rows[2]);
  });

  it('switches and rates sources, and shows Remove only on removable rows', async () => {
    const sources = makeSources();
    render(<NewsSourcesSettings sources={sources} />);
    await userEvent.click(
      screen.getByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    );
    const rating = screen.getByRole('radiogroup', { name: 'Reliability for Aggregator' });
    await userEvent.click(within(rating).getByRole('radio', { name: '3 stars' }));
    expect(sources.setEnabled).toHaveBeenCalledWith(rows[0], false);
    expect(sources.setRating).toHaveBeenCalledWith(rows[1], 3);

    expect(
      screen.queryByRole('button', { name: 'Remove Official site (Liverpool)' }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Aggregator' }));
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

  it('takes a feed URL, a name, a type and stars, and submits them', async () => {
    const sources = makeSources({}, { url: 'https://feeds.example.com/rs', name: 'Pod' });
    render(<NewsSourcesSettings sources={sources} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'RSS feed URL' }), 's');
    expect(sources.addFeed.setUrl).toHaveBeenLastCalledWith('https://feeds.example.com/rss');
    await userEvent.type(screen.getByRole('textbox', { name: 'Feed name (optional)' }), 's');
    expect(sources.addFeed.setName).toHaveBeenLastCalledWith('Pods');
    const type = screen.getByRole('combobox', { name: 'Feed type' });
    expect(
      within(type)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Type', 'Club', 'League', 'Newspaper', 'Blog', 'Aggregator', 'Agency', 'Other']);
    await userEvent.selectOptions(type, 'Newspaper');
    expect(sources.addFeed.setKind).toHaveBeenCalledWith('Newspaper');
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new feed' });
    expect(stars).toHaveTextContent('3/5');
    await userEvent.click(within(stars).getByRole('radio', { name: '5 stars' }));
    expect(sources.addFeed.setRating).toHaveBeenCalledWith(5);
    await userEvent.click(screen.getByRole('button', { name: 'Add feed' }));
    expect(sources.addFeed.submit).toHaveBeenCalledOnce();
  });

  it('starts the new feed’s stars empty, and asks for them without blaming the URL', () => {
    const ratingError = 'Pick a star rating for the feed.';
    render(
      <NewsSourcesSettings
        sources={makeSources({}, { url: 'https://feeds.example.com/rss', rating: 0, ratingError })}
      />,
    );
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new feed' });
    expect(stars).toHaveTextContent('–/5');
    expect(within(stars).queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(ratingError);
    expect(screen.getByRole('textbox', { name: 'RSS feed URL' })).toHaveAttribute(
      'aria-invalid',
      'false',
    );
  });

  it('asks for a type, marking the type box', () => {
    const kindError = 'Pick a type for the feed.';
    render(<NewsSourcesSettings sources={makeSources({}, { kindError })} />);
    expect(screen.getByRole('alert')).toHaveTextContent(kindError);
    expect(screen.getByRole('combobox', { name: 'Feed type' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('says it is checking, with Add feed off, until the check ends', () => {
    const { rerender } = render(
      <NewsSourcesSettings sources={makeSources({}, { isChecking: true, status: 'Checking…' })} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Checking…');
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeDisabled();

    rerender(<NewsSourcesSettings sources={makeSources({}, { status: '' })} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows why a feed was refused or failed, against the URL field', () => {
    const error = 'The feed answered HTTP 404.';
    render(
      <NewsSourcesSettings
        sources={makeSources({}, { url: 'https://broken.example/rss', error })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(error);
    const field = screen.getByRole('textbox', { name: 'RSS feed URL' });
    expect(field).toHaveValue('https://broken.example/rss');
    expect(field).toHaveAccessibleDescription(error);
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('says when there are no sources, and still offers Add feed', () => {
    const sources = makeSources({
      sources: [],
      pagination: { page: 0, pageCount: 1, from: 0, to: 0, total: 0 },
    });
    render(<NewsSourcesSettings sources={sources} />);
    expect(
      screen.getByText('No news sources yet. Add a suggested one or paste a feed URL below.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <NewsSourcesSettings sources={makeSources({ status: 'loading' })} />,
    );
    expect(screen.getByText('Loading news sources…')).toHaveAttribute('role', 'status');
    const sources = makeSources({ status: 'error' });
    rerender(<NewsSourcesSettings sources={sources} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(sources.retry).toHaveBeenCalledOnce();
  });
});
