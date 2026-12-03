import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import { buildCreators, type CreatorsState, type FollowedCreator } from '../../hooks/useCreators';
import { paginate } from '../../hooks/usePager';
import { creatorFixtures } from '../../mocks/fixtures';
import { PLATFORM } from '../../schemas/creator.schema';
import type { Creator } from '../../types/settings.types';
import { CreatorsSettings } from './CreatorsSettings';

const { followed, suggestions } = buildCreators(creatorFixtures);

const rowOf = (c: Creator): FollowedCreator => ({
  ...c,
  kindLabel: PLATFORM[c.platform].label,
  detail: c.feedUrl ?? c.handle ?? '',
  activity: c.enabled ? '' : 'Paused',
  tags: c.covers.map((name) => ({ name, crest: null })),
});

const makeCreators = (
  overrides: Partial<CreatorsState> = {},
  addFeed: Partial<CreatorsState['addFeed']> = {},
): CreatorsState => ({
  status: 'ready',
  retry: vi.fn(),
  followedCount: followed.length,
  pagination: paginate(followed.length, 0),
  setPage: vi.fn(),
  followed: followed.map(rowOf),
  suggestions,
  follow: vi.fn(),
  setEnabled: vi.fn(),
  setRating: vi.fn(),
  remove: vi.fn(),
  addFeed: {
    url: '',
    setUrl: vi.fn(),
    name: '',
    setName: vi.fn(),
    rating: 3,
    setRating: vi.fn(),
    submit: vi.fn(),
    isChecking: false,
    status: '',
    error: null,
    ratingError: null,
    ...addFeed,
  },
  ...overrides,
});

const discovery = { query: '', submitted: null, platform: 'all', club: null } as const;
const search: CreatorSearchState = {
  ...discovery,
  ...searchCreators([], followTargetFixtures, discovery),
  results: [],
  pagination: paginate(0, 0),
  setPage: vi.fn(),
  isOpen: false,
  open: vi.fn(),
  close: vi.fn(),
  status: 'idle',
  failed: [],
  retry: vi.fn(),
  setQuery: vi.fn(),
  run: vi.fn(),
  clear: vi.fn(),
  setPlatform: vi.fn(),
  setClub: vi.fn(),
  setFollowed: vi.fn(),
};

const LINK = 'Apple Podcasts, YouTube or feed URL';

describe('CreatorsSettings', () => {
  it('shows each followed creator with its switch, platform, clubs, feed and rating', () => {
    render(<CreatorsSettings creators={makeCreators()} search={search} />);
    expect(screen.getByRole('heading', { level: 3, name: 'You follow · 4' })).toBeInTheDocument();
    const [beat, tactics, podcast, kop] = within(
      screen.getByRole('list', { name: 'People you follow' }),
    ).getAllByRole('listitem');

    expect(beat).toHaveTextContent('Liverpool beat writerBlueskyLiverpool@beatwriter.example');
    expect(
      within(beat!).getByRole('switch', { name: 'Turn off Liverpool beat writer' }),
    ).toBeChecked();
    // No rating of their own: the catalog's default.
    expect(
      within(beat!).getByRole('radiogroup', { name: 'Reliability for Liverpool beat writer' }),
    ).toHaveTextContent('5/5');
    expect(
      within(tactics!).getByRole('radiogroup', { name: 'Reliability for Tactics analyst' }),
    ).toHaveTextContent('2/5');
    expect(podcast).toHaveTextContent('Paused');
    expect(
      within(podcast!).getByRole('switch', { name: 'Turn on Weekly football podcast' }),
    ).not.toBeChecked();
    expect(kop).toHaveTextContent(
      'Kop End WeeklyPodcastLiverpoolhttps://feeds.example.com/kop-end-weekly',
    );
    expect(within(kop!).getByRole('button', { name: 'Remove Kop End Weekly' })).toBeInTheDocument();
  });

  it('switches, rates and removes a creator, and follows a suggestion', async () => {
    const creators = makeCreators();
    render(<CreatorsSettings creators={creators} search={search} />);
    await userEvent.click(screen.getByRole('switch', { name: 'Turn off Tactics analyst' }));
    expect(creators.setEnabled).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'cr-tactics' }),
      false,
    );
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for Tactics analyst' });
    await userEvent.click(within(stars).getByRole('radio', { name: '4 stars' }));
    expect(creators.setRating).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'cr-tactics' }),
      4,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove Kop End Weekly' }));
    expect(creators.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'cr-kop' }));

    const chip = screen.getByRole('button', { name: 'Follow Merseyside Matchday on YouTube' });
    expect(chip).toHaveTextContent('+ Merseyside Matchday · YouTube, Liverpool');
    await userEvent.click(chip);
    expect(creators.follow).toHaveBeenCalledWith('cr-mersey');
  });

  it('takes a link, a name and stars, and submits them', async () => {
    const creators = makeCreators({}, { url: 'https://podcasts.apple.com/x/id', name: 'Po' });
    render(<CreatorsSettings creators={creators} search={search} />);
    await userEvent.type(screen.getByRole('textbox', { name: LINK }), '1');
    expect(creators.addFeed.setUrl).toHaveBeenLastCalledWith('https://podcasts.apple.com/x/id1');
    await userEvent.type(screen.getByRole('textbox', { name: 'Creator name (optional)' }), 'd');
    expect(creators.addFeed.setName).toHaveBeenLastCalledWith('Pod');
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new creator' });
    expect(stars).toHaveTextContent('3/5');
    await userEvent.click(within(stars).getByRole('radio', { name: '5 stars' }));
    expect(creators.addFeed.setRating).toHaveBeenCalledWith(5);
    await userEvent.click(screen.getByRole('button', { name: 'Add feed' }));
    expect(creators.addFeed.submit).toHaveBeenCalledOnce();
  });

  it('starts the new creator’s stars empty, and asks for them without blaming the link', () => {
    const ratingError = 'Pick a star rating for the creator.';
    const creators = makeCreators(
      {},
      { url: 'https://feeds.example.com/rss', rating: 0, ratingError },
    );
    render(<CreatorsSettings creators={creators} search={search} />);
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new creator' });
    expect(stars).toHaveTextContent('–/5');
    expect(screen.getByRole('alert')).toHaveTextContent(ratingError);
    expect(screen.getByRole('textbox', { name: LINK })).toHaveAttribute('aria-invalid', 'false');
  });

  it('says it is checking, with Add feed off, until the check ends', () => {
    const { rerender } = render(
      <CreatorsSettings
        creators={makeCreators({}, { isChecking: true, status: 'Checking…' })}
        search={search}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Checking…');
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeDisabled();

    rerender(<CreatorsSettings creators={makeCreators()} search={search} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeEnabled();
  });

  it('shows why a link was refused or failed, against the link field', () => {
    const error = 'Couldn’t find an active soccer podcast at that Apple Podcasts link.';
    const url = 'https://podcasts.apple.com/gb/podcast/gone/id999';
    render(<CreatorsSettings creators={makeCreators({}, { url, error })} search={search} />);
    expect(screen.getByRole('alert')).toHaveTextContent(error);
    const field = screen.getByRole('textbox', { name: LINK });
    expect(field).toHaveValue(url);
    expect(field).toHaveAccessibleDescription(error);
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('says when you follow no one, and still offers Add feed', () => {
    const creators = makeCreators({ followed: [], followedCount: 0, pagination: paginate(0, 0) });
    render(<CreatorsSettings creators={creators} search={search} />);
    expect(screen.getByText(/You don’t follow anyone yet/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <CreatorsSettings creators={makeCreators({ status: 'loading' })} search={search} />,
    );
    expect(screen.getByText('Loading journalists and creators…')).toBeInTheDocument();
    const creators = makeCreators({ status: 'error' });
    rerender(<CreatorsSettings creators={creators} search={search} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(creators.retry).toHaveBeenCalledOnce();
  });
});
