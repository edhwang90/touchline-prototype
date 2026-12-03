import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import {
  buildCreators,
  creatorSubtitle,
  creatorVia,
  type CreatorsState,
} from '../../hooks/useCreators';
import { paginate } from '../../hooks/usePager';
import { creatorFixtures } from '../../mocks/fixtures';
import { CreatorsSettings } from './CreatorsSettings';

const { followed, suggestions } = buildCreators(creatorFixtures);

const makeCreators = (overrides: Partial<CreatorsState> = {}): CreatorsState => ({
  status: 'ready',
  retry: vi.fn(),
  followedCount: followed.length,
  pagination: paginate(followed.length, 0),
  setPage: vi.fn(),
  followed: followed.map((c) => ({
    ...c,
    subtitle: creatorSubtitle(c),
    via: creatorVia(c),
    tags: c.covers.map((name) => ({ name, crest: null })),
  })),
  suggestions,
  follow: vi.fn(),
  unfollow: vi.fn(),
  link: '',
  setLink: vi.fn(),
  linkError: null,
  submitLink: vi.fn(),
  canAddByLink: true,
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

describe('CreatorsSettings', () => {
  it('shows who you follow with their handle, platform, clubs and feed', () => {
    render(<CreatorsSettings creators={makeCreators()} search={search} />);
    expect(screen.getByRole('heading', { level: 3, name: 'You follow · 4' })).toBeInTheDocument();
    const cards = within(screen.getByRole('list', { name: 'People you follow' })).getAllByRole(
      'listitem',
    );
    expect(cards.map((card) => card.textContent)).toEqual([
      'BWLiverpool beat writer@beatwriter.exampleBlueskyLiverpoolvia public feedFollowing',
      'TATactics analystTactics Weekly · Match analysisYouTubevia channel RSSFollowing',
      'FPWeekly football podcastThe Touchline PodPodcastPremier Leaguevia RSSFollowing',
      'KEKop End Weekly312 episodesPodcastLiverpooladded from searchFollowing',
    ]);
  });

  it('unfollows from a card and follows a suggestion', async () => {
    const creators = makeCreators();
    render(<CreatorsSettings creators={creators} search={search} />);
    await userEvent.click(screen.getByRole('button', { name: 'Unfollow Tactics analyst' }));
    const chip = screen.getByRole('button', { name: 'Follow Merseyside Matchday on YouTube' });
    expect(chip).toHaveTextContent('+ Merseyside Matchday · YouTube, Liverpool');
    await userEvent.click(chip);
    expect(creators.unfollow).toHaveBeenCalledWith('cr-tactics');
    expect(creators.follow).toHaveBeenCalledWith('cr-mersey');
  });

  it('says when you follow no one', () => {
    const creators = makeCreators({ followed: [], followedCount: 0, pagination: paginate(0, 0) });
    render(<CreatorsSettings creators={creators} search={search} />);
    expect(screen.getByText(/You don’t follow anyone yet/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <CreatorsSettings creators={makeCreators({ status: 'loading' })} search={search} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading journalists and creators…');
    const creators = makeCreators({ status: 'error' });
    rerender(<CreatorsSettings creators={creators} search={search} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(creators.retry).toHaveBeenCalledOnce();
  });
});
