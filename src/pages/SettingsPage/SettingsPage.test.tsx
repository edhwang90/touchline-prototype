import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
// Deep imports so a test can sign in as a guest (the mock user is the admin) and stand in for
// signing out.
import { authService } from '@/features/auth/services/authService';
import { profileService } from '@/features/auth/services/profileService';
import { customFeedsService } from '@/features/settings';
import { useSettingsStore, useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SettingsPage } from './SettingsPage';

// The mock services keep changes for the whole file, so each test puts back what it changes.

const renderPage = () => renderWithProviders(<SettingsPage />, { route: '/settings' });
const list = (name: string) => screen.getByRole('list', { name });
const pager = (name: string | RegExp) => screen.getByRole('navigation', { name });
// The search box on the page, which opens the search modal.
const OPEN_SEARCH = 'Search podcasts, YouTube channels, reporters…';
const searchModal = () => screen.getByRole('dialog', { name: 'Find people and shows' });
// News sources and Journalists & creators each have an Add feed form.
const section = (name: string) => screen.getByRole('region', { name });
const CREATOR_LINK = 'Apple Podcasts, YouTube or feed URL';

describe('SettingsPage', () => {
  beforeEach(() => {
    useSettingsStore.setState(useSettingsStore.getInitialState());
    useUiStore.setState({ theme: 'system', timeZone: null, clock: '24h', followModalOpen: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells a guest their changes save in this browser, and Delete my data erases them', async () => {
    guestSession.start();
    await customFeedsService.add({ url: 'https://feeds.example.com/rss', name: 'Mine', rating: 3 });
    renderPage();
    expect(
      await screen.findByText('Changes save in this browser as you make them.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Mine')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete my data' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete my data' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' }),
      'DELETE',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete my data' }));

    await waitFor(() => expect(guestSession.isActive()).toBe(false));
    expect(localStorage.getItem('touchline.guest.sources')).toBeNull();
    expect(localStorage.getItem('touchline.guest.feeds')).toBeNull();
  });

  it('shows the admin Add feed and catalog Remove, and Sign out but not Delete my account', async () => {
    renderPage();
    expect(
      screen.getByText('Changes save to your Touchline server as you make them.'),
    ).toBeInTheDocument();
    // Removing a catalog source is admin-only, so once it shows the role has loaded.
    expect(
      await screen.findByRole('button', { name: 'Remove Official site (Liverpool)' }),
    ).toBeInTheDocument();
    expect(
      within(section('News sources')).getByRole('button', { name: 'Add feed' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: CREATOR_LINK })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Server & data' })).not.toBeInTheDocument();
  });

  it('shows a guest Add feed for their own feeds', async () => {
    vi.spyOn(profileService, 'getMyProfile').mockResolvedValue({ userId: 'g1', role: 'guest' });
    renderPage();
    // Delete my account is guest-only, so once it shows the role has loaded.
    expect(await screen.findByRole('button', { name: 'Delete my account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'News sources' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'RSS feed URL' })).toBeInTheDocument();
    expect(
      within(section('News sources')).getByRole('button', { name: 'Add feed' }),
    ).toBeInTheDocument();
    // A guest still runs their own list, but can't remove catalog sources from it.
    expect(
      screen.getByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Remove Official site (Liverpool)' }),
    ).not.toBeInTheDocument();
    // Everyone searches for creators, and adds them by link like news feeds.
    expect(screen.getByRole('button', { name: OPEN_SEARCH })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: CREATOR_LINK })).toBeInTheDocument();
  });

  it('signs out from Account', async () => {
    const signOut = vi.spyOn(authService, 'signOut').mockResolvedValue();
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
  });

  it('deletes a guest’s account only after DELETE is typed, and Cancel backs out', async () => {
    vi.spyOn(profileService, 'getMyProfile').mockResolvedValue({ userId: 'g1', role: 'guest' });
    const remove = vi.spyOn(profileService, 'deleteMyAccount').mockResolvedValue();
    renderPage();
    const open = await screen.findByRole('button', { name: 'Delete my account' });

    await userEvent.click(open);
    await userEvent.type(screen.getByRole('textbox', { name: 'Type DELETE to confirm' }), 'DEL');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(open);
    const dialog = screen.getByRole('dialog', { name: 'Delete my account' });
    const field = within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' });
    expect(field).toHaveValue('');
    const confirm = within(dialog).getByRole('button', { name: 'Delete my account' });
    expect(confirm).toBeDisabled();
    await userEvent.type(field, 'DELETE');
    await userEvent.click(confirm);
    expect(remove).toHaveBeenCalledOnce();
  });

  it('unfollows from a row, follows back from the suggestions, and opens the Follow modal', async () => {
    renderPage();
    const clubs = await screen.findByRole('list', { name: 'Clubs' });
    expect(clubs).toHaveTextContent('Liverpool');
    // Clubs and competitions page on their own: 2 clubs, 3 competitions.
    expect(pager('Pages of clubs you follow')).toHaveTextContent('Showing 1–2 of 2');
    expect(pager('Pages of competitions you follow')).toHaveTextContent('Showing 1–3 of 3');

    await userEvent.click(within(clubs).getByRole('button', { name: 'Unfollow Liverpool' }));
    await waitFor(() => expect(list('Clubs')).not.toHaveTextContent('Liverpool'));
    expect(await screen.findByText('Unfollowed Liverpool')).toBeInTheDocument();
    expect(pager('Pages of clubs you follow')).toHaveTextContent('Showing 1–1 of 1');

    await userEvent.click(screen.getByRole('button', { name: 'Follow Liverpool' }));
    await userEvent.click(screen.getByRole('button', { name: 'Follow Chelsea' }));
    await waitFor(() =>
      expect(pager('Pages of clubs you follow')).toHaveTextContent('Showing 1–3 of 3'),
    );
    expect(list('Clubs')).toHaveTextContent(/Real Madrid.*Liverpool.*Chelsea/);
    expect(screen.queryByRole('button', { name: 'Follow Chelsea' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Unfollow Chelsea' }));
    await waitFor(() =>
      expect(pager('Pages of clubs you follow')).toHaveTextContent('Showing 1–2 of 2'),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add a club or competition' }));
    expect(screen.getByRole('dialog', { name: 'Follow a club or league' })).toBeInTheDocument();
  });

  it('switches a source off and on', async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    );
    const off = screen.getByRole('switch', { name: 'Turn on Official site (Liverpool)' });
    expect(off).not.toBeChecked();
    expect(off.closest('li')).toHaveTextContent('Paused');

    await userEvent.click(off);
    const on = await screen.findByRole('switch', { name: 'Turn off Official site (Liverpool)' });
    expect(on.closest('li')).toHaveTextContent('23 this month');
  });

  it('rates a source', async () => {
    renderPage();
    const rating = await screen.findByRole('radiogroup', {
      name: 'Reliability for Beat reporter (Liverpool)',
    });
    expect(rating).toHaveTextContent('4/5');
    await userEvent.click(within(rating).getByRole('radio', { name: '2 stars' }));
    expect(within(rating).getByRole('radio', { name: '2 stars' })).toBeChecked();
    expect(rating).toHaveTextContent('2/5');

    await userEvent.click(within(rating).getByRole('radio', { name: '4 stars' }));
    await waitFor(() => expect(rating).toHaveTextContent('4/5'));
  });

  it('adds a suggested source on the last page, then removes it back to the suggestions', async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add Regional paper as a news source' }),
    );
    expect(pager('News source pages')).toHaveTextContent('Showing 6–9 of 9');
    expect(list('News sources')).toHaveTextContent('Regional paper');
    expect(list('News sources')).toHaveTextContent('Just added');
    expect(
      screen.queryByRole('button', { name: 'Add Regional paper as a news source' }),
    ).not.toBeInTheDocument();

    // The admin can take a catalog source off their list again.
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Regional paper (Liverpool)' }),
    );
    expect(list('News sources')).not.toHaveTextContent('Regional paper');
    expect(pager('News source pages')).toHaveTextContent('Showing 6–8 of 8');
    expect(
      await screen.findByRole('button', { name: 'Add Regional paper as a news source' }),
    ).toBeInTheDocument();
  });

  it('refuses a pasted URL that isn’t a feed, is already listed, or can’t be read', async () => {
    renderPage();
    const field = await screen.findByRole('textbox', { name: 'RSS feed URL' });
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new feed' });
    await userEvent.click(within(stars).getByRole('radio', { name: '3 stars' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Feed type' }), 'Blog');
    const paste = async (url: string) => {
      await userEvent.clear(field);
      await userEvent.paste(url);
      await userEvent.click(
        within(section('News sources')).getByRole('button', { name: 'Add feed' }),
      );
    };

    await paste('not a feed');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a feed URL that starts with http:// or https://.',
    );
    expect(field).toHaveAttribute('aria-invalid', 'true');

    await paste('https://liverpool.example/news/rss');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Official site (Liverpool) is already in your sources.',
    );

    // The mock check fails a URL with "broken" in it, so nothing is saved and the URL stays.
    await paste('https://broken.example/rss');
    expect(await screen.findByRole('alert')).toHaveTextContent('The feed answered HTTP 404.');
    expect(field).toHaveValue('https://broken.example/rss');
    expect(pager('News source pages')).toHaveTextContent('Showing 1–5 of 8');
  });

  it('checks a pasted feed, saves it as the user’s own, and lists it under its type', async () => {
    renderPage();
    const field = await screen.findByRole('textbox', { name: 'RSS feed URL' });
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new feed' });
    expect(stars).toHaveTextContent('–/5');
    await userEvent.click(within(stars).getByRole('radio', { name: '4 stars' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Feed type' }), 'Newspaper');
    await userEvent.click(field);
    await userEvent.paste('https://www.newfeed.example/rss');
    await userEvent.click(
      within(section('News sources')).getByRole('button', { name: 'Add feed' }),
    );
    expect(
      await screen.findByText(
        'Saved Matchday Wire. 6 recent stories, 4 about clubs and leagues in the catalog.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(list('News sources')).toHaveTextContent('Matchday WireNewspaper'));
    expect(field).toHaveValue('');
    expect(stars).toHaveTextContent('–/5');
    expect(pager('News source pages')).toHaveTextContent('Showing 6–9 of 9');

    await userEvent.click(screen.getByRole('button', { name: 'Remove Matchday Wire' }));
    await waitFor(() => expect(list('News sources')).not.toHaveTextContent('Matchday Wire'));
    expect(await screen.findByText('Removed Matchday Wire')).toBeInTheDocument();
  });

  it('searches podcasts and channels in the search modal, with platform counts', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: OPEN_SEARCH }));
    const modal = searchModal();
    await userEvent.type(within(modal).getByRole('searchbox'), 'liverpool{Enter}');
    expect(await within(modal).findByText(/Results for/)).toHaveTextContent(
      'Results for “liverpool” · 4',
    );
    expect(within(modal).getByRole('tab', { name: 'Podcasts 2' })).toBeInTheDocument();
    expect(within(modal).getByRole('tab', { name: 'YouTube 2' })).toBeInTheDocument();
    // Kop End Weekly's feed is a catalog creator's, which the admin follows.
    expect(
      within(list('Search results')).getByRole('button', {
        name: 'Unfollow Kop End Weekly: a Liverpool FC podcast',
      }),
    ).toHaveTextContent('Unfollow');

    await userEvent.click(within(modal).getByRole('button', { name: 'Clear' }));
    expect(within(modal).queryByRole('tablist')).not.toBeInTheDocument();
    expect(within(modal).getByRole('searchbox')).toHaveValue('');

    await userEvent.type(within(modal).getByRole('searchbox'), 'tactics{Enter}');
    expect(await within(modal).findByRole('tab', { name: 'All 2' })).toBeInTheDocument();
    // Narrow to is hidden for now (see CreatorSearch.tsx). Uncomment with it.
    // const narrow = screen.getByRole('group', { name: 'Narrow to' });
    // await userEvent.click(within(narrow).getByRole('button', { name: 'Premier League' }));
    // expect(screen.getByRole('tab', { name: 'All 1' })).toHaveAttribute('aria-selected', 'true');
    const results = within(list('Search results')).getAllByRole('listitem');
    expect(results).toHaveLength(2);
    expect(results.map((row) => row.textContent)).toContainEqual(
      expect.stringContaining('The Tactics BoardYouTube · @thetacticsboard · 1.2M subscribers'),
    );
  });

  it('adds a pasted Apple Podcasts link under the show’s own name, at the stars picked', async () => {
    renderPage();
    const field = await screen.findByRole('textbox', { name: CREATOR_LINK });
    const stars = screen.getByRole('radiogroup', { name: 'Reliability for the new creator' });
    expect(stars).toHaveTextContent('–/5');
    await userEvent.click(within(stars).getByRole('radio', { name: '4 stars' }));
    await userEvent.click(field);
    await userEvent.paste(
      'https://podcasts.apple.com/gb/podcast/the-premier-league-debrief/id1000004',
    );
    await userEvent.click(
      within(section('Journalists & creators')).getByRole('button', { name: 'Add feed' }),
    );
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 5' }),
    ).toBeInTheDocument();
    const row = within(list('People you follow')).getAllByRole('listitem').at(-1);
    expect(row).toHaveTextContent('The Premier League DebriefPodcast');
    expect(
      within(row!).getByRole('radiogroup', { name: 'Reliability for The Premier League Debrief' }),
    ).toHaveTextContent('4/5');
    expect(field).toHaveValue('');
    expect(stars).toHaveTextContent('–/5');

    // The mock catalog lasts the whole file, so leave the admin's follows as they were.
    await userEvent.click(
      within(row!).getByRole('button', { name: 'Remove The Premier League Debrief' }),
    );
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 4' }),
    ).toBeInTheDocument();
  });

  it('puts a podcast the admin follows from search into "You follow"', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 4' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: OPEN_SEARCH }));
    await userEvent.type(within(searchModal()).getByRole('searchbox'), 'anfield{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'Follow The Anfield Hour' }));
    expect(
      await within(searchModal()).findByRole('button', { name: 'Unfollow The Anfield Hour' }),
    ).toHaveTextContent('Unfollow');

    // The page behind the modal is inert, so close it to reach "You follow".
    await userEvent.click(within(searchModal()).getByRole('button', { name: 'Close' }));
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 5' }),
    ).toBeInTheDocument();
    const row = within(list('People you follow')).getAllByRole('listitem').at(-1);
    expect(row).toHaveTextContent(
      'The Anfield HourPodcastLILiverpoolhttps://feeds.example.com/anfield-hour',
    );
    // Search has no stars to pick, so it starts at the default.
    expect(
      within(row!).getByRole('radiogroup', { name: 'Reliability for The Anfield Hour' }),
    ).toHaveTextContent('3/5');

    await userEvent.click(within(row!).getByRole('button', { name: 'Remove The Anfield Hour' }));
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 4' }),
    ).toBeInTheDocument();
  });

  it('keeps a channel a guest follows from search in this browser, until they unfollow it', async () => {
    guestSession.start();
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: OPEN_SEARCH }));
    await userEvent.type(within(searchModal()).getByRole('searchbox'), 'kop{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'Follow Kop Talk TV' }));

    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 1' }),
    ).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('touchline.guest.own-creators') ?? '[]')).toEqual([
      expect.objectContaining({ name: 'Kop Talk TV', platform: 'youtube', handle: '@koptalktv' }),
    ]);

    await userEvent.click(within(searchModal()).getByRole('button', { name: 'Close' }));
    await userEvent.click(
      within(list('People you follow')).getByRole('button', { name: 'Remove Kop Talk TV' }),
    );
    expect(
      await screen.findByText(
        'You don’t follow anyone yet. Search above, add a suggested one, or paste a link below.',
      ),
    ).toBeInTheDocument();
    expect(localStorage.getItem('touchline.guest.own-creators')).toBe('[]');

    // Closing kept the search, so reopening offers the channel again.
    await userEvent.click(screen.getByRole('button', { name: OPEN_SEARCH }));
    expect(
      within(list('Search results')).getByRole('button', { name: 'Follow Kop Talk TV' }),
    ).toHaveTextContent('+ Follow');
  });

  it('switches the theme in Appearance, the only theme control now', async () => {
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(useUiStore.getState().theme).toBe('dark');

    await userEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(useUiStore.getState().theme).toBe('light');
  });
});
