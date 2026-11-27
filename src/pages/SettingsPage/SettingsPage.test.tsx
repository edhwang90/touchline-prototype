import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppHeader } from '@/components/shared';
import { guestSession } from '@/features/auth';
// Deep imports so a test can sign in as a guest (the mock user is the admin) and stand in for
// signing out.
import { authService } from '@/features/auth/services/authService';
import { profileService } from '@/features/auth/services/profileService';
import { useSettingsStore, useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { SettingsPage } from './SettingsPage';

// The mock services keep changes for the whole file, so each test puts back what it changes.

const renderPage = () => renderWithProviders(<SettingsPage />, { route: '/settings' });
const list = (name: string) => screen.getByRole('list', { name });
const pager = (name: string | RegExp) => screen.getByRole('navigation', { name });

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
    renderPage();
    expect(
      await screen.findByText('Changes save in this browser as you make them.'),
    ).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete my data' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete my data' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' }),
      'DELETE',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete my data' }));

    await waitFor(() => expect(guestSession.isActive()).toBe(false));
    expect(localStorage.getItem('touchline.guest.sources')).toBeNull();
  });

  it('shows the admin Server & data, Users, Add feed and "Have a link?", and Sign out but not Delete my account', async () => {
    renderPage();
    expect(
      screen.getByText('Changes save to your Touchline server as you make them.'),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Server & data' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Server & data' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add feed' })).toBeInTheDocument();
    expect(screen.getByText('Have a link?')).toBeInTheDocument();
  });

  it('shows a guest no Server & data, Users, Add feed or "Have a link?"', async () => {
    vi.spyOn(profileService, 'getMyProfile').mockResolvedValue({ userId: 'g1', role: 'guest' });
    renderPage();
    // Delete my account is guest-only, so once it shows the role has loaded.
    expect(await screen.findByRole('button', { name: 'Delete my account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'News sources' })).toBeInTheDocument();
    await screen.findByRole('searchbox');
    expect(screen.queryByRole('heading', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Server & data' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Server & data' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add feed' })).not.toBeInTheDocument();
    expect(screen.queryByText('Have a link?')).not.toBeInTheDocument();
    // A guest still runs their own list.
    expect(
      screen.getByRole('switch', { name: 'Turn off Official site (Liverpool)' }),
    ).toBeInTheDocument();
  });

  it('signs out from Account', async () => {
    const signOut = vi.spyOn(authService, 'signOut').mockResolvedValue();
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
  });

  it('clears every guest account only after DELETE is typed', async () => {
    renderPage();
    expect(await screen.findByText('2 guest accounts')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear all users and their data' }));
    const dialog = screen.getByRole('dialog', { name: 'Clear all users and their data' });
    const field = within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' });
    const confirm = within(dialog).getByRole('button', { name: 'Clear all users' });

    await userEvent.type(field, 'delete');
    expect(confirm).toBeDisabled();
    await userEvent.clear(field);
    await userEvent.type(field, 'DELETE');
    await userEvent.click(confirm);

    expect(await screen.findByText('No guest accounts yet')).toBeInTheDocument();
    expect(screen.getByText('Cleared 2 guest accounts.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear all users and their data' })).toBeDisabled();
    // The admin's own data stays.
    expect(screen.getByRole('list', { name: 'Clubs' })).toHaveTextContent('Liverpool');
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
    expect(pager(/Pages of clubs/)).toHaveTextContent('Showing 1–5 of 5');

    await userEvent.click(within(clubs).getByRole('button', { name: 'Unfollow Liverpool' }));
    await waitFor(() => expect(list('Clubs')).not.toHaveTextContent('Liverpool'));
    expect(pager(/Pages of clubs/)).toHaveTextContent('Showing 1–4 of 4');

    await userEvent.click(screen.getByRole('button', { name: 'Follow Liverpool' }));
    await userEvent.click(screen.getByRole('button', { name: 'Follow Chelsea' }));
    await waitFor(() => expect(pager(/Pages of clubs/)).toHaveTextContent('Showing 1–5 of 6'));
    expect(list('Clubs')).toHaveTextContent(/Real Madrid.*Liverpool.*Chelsea/);
    expect(screen.queryByRole('button', { name: 'Follow Chelsea' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Unfollow Chelsea' }));
    await waitFor(() => expect(pager(/Pages of clubs/)).toHaveTextContent('Showing 1–5 of 5'));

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

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Regional paper (Liverpool)' }),
    );
    expect(list('News sources')).not.toHaveTextContent('Regional paper');
    expect(pager('News source pages')).toHaveTextContent('Showing 6–8 of 8');
    expect(
      await screen.findByRole('button', { name: 'Add Regional paper as a news source' }),
    ).toBeInTheDocument();
  });

  it('checks a pasted feed URL before adding it', async () => {
    renderPage();
    const field = await screen.findByRole('textbox', { name: 'RSS feed URL' });
    const addFeed = screen.getByRole('button', { name: 'Add feed' });

    await userEvent.type(field, 'not a feed');
    await userEvent.click(addFeed);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a feed URL that starts with http:// or https://.',
    );
    expect(field).toHaveAttribute('aria-invalid', 'true');

    await userEvent.clear(field);
    await userEvent.type(field, 'https://liverpool.example/news/rss{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Official site (Liverpool) is already in your sources.',
    );

    await userEvent.clear(field);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.type(field, 'https://www.newfeed.example/rss');
    await userEvent.click(addFeed);
    await waitFor(() => expect(list('News sources')).toHaveTextContent('newfeed.example'));
    expect(field).toHaveValue('');
    expect(pager('News source pages')).toHaveTextContent('Showing 6–9 of 9');

    await userEvent.click(screen.getByRole('button', { name: 'Remove newfeed.example' }));
    expect(list('News sources')).not.toHaveTextContent('newfeed.example');
  });

  it('searches people and shows, with platform counts and a club filter', async () => {
    renderPage();
    await userEvent.type(await screen.findByRole('searchbox'), 'kop{Enter}');
    expect(screen.getByText(/Results for/)).toHaveTextContent('Results for “kop” · 1');
    expect(within(list('Search results')).getByRole('listitem')).toHaveTextContent(
      'Kop End Weekly',
    );
    expect(screen.getByRole('tab', { name: 'Podcasts 1' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'YouTube 0' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('');

    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('tab', { name: 'All 10' })).toBeInTheDocument();
    const narrow = screen.getByRole('group', { name: 'Narrow to' });
    await userEvent.click(within(narrow).getByRole('button', { name: 'Real Madrid' }));
    expect(screen.getByRole('tab', { name: 'All 2' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Podcasts 1' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'YouTube 1' }));
    const results = within(list('Search results')).getAllByRole('listitem');
    expect(results).toHaveLength(1);
    expect(results[0]).toHaveTextContent('Madrid Tactics LabYouTube');
  });

  it('puts someone followed from search into "You follow"', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 4' }),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'red pass{Enter}');
    await userEvent.click(
      within(list('Search results')).getByRole('button', { name: 'Follow Red Pass' }),
    );

    expect(screen.getByRole('heading', { level: 3, name: 'You follow · 5' })).toBeInTheDocument();
    const card = within(list('People you follow')).getAllByRole('listitem').at(-1);
    expect(card).toHaveTextContent('Red Pass148 episodesPodcastLILiverpooladded from search');
    expect(
      within(list('Search results')).getByRole('button', { name: 'Unfollow Red Pass' }),
    ).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(within(card!).getByRole('button', { name: 'Unfollow Red Pass' }));
    expect(
      await screen.findByRole('heading', { level: 3, name: 'You follow · 4' }),
    ).toBeInTheDocument();
  });

  it('changes, tests and saves the scores provider, and Cancel discards an edit', async () => {
    renderPage();
    const card = await screen.findByRole('region', { name: 'Scores provider' });
    expect(await within(card).findByText(/3f9a/)).toBeInTheDocument();
    expect(card).toHaveTextContent('Live refresh every 15 min');

    await userEvent.click(within(card).getByRole('button', { name: 'Change provider' }));
    await userEvent.selectOptions(
      within(card).getByRole('combobox', { name: 'Provider' }),
      'API-Football',
    );
    await userEvent.type(within(card).getByLabelText('API key'), 'abcd1234');
    await userEvent.click(within(card).getByRole('button', { name: 'Test connection' }));
    expect(await within(card).findByRole('status')).toHaveTextContent(
      'Connection works with API-Football',
    );

    // A changed draft needs a new test.
    await userEvent.type(within(card).getByLabelText('API key'), '5');
    await userEvent.type(within(card).getByLabelText('API key'), '{Backspace}');
    expect(within(card).getByRole('status')).toHaveTextContent('');

    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(card).toHaveTextContent('Provider API-Football'));
    expect(card).toHaveTextContent('API key ending in ••••••••••••1234');
    expect(card).not.toHaveTextContent('3f9a');

    await userEvent.click(within(card).getByRole('button', { name: 'Change provider' }));
    expect(within(card).getByLabelText('API key')).toHaveValue('');
    await userEvent.selectOptions(
      within(card).getByRole('combobox', { name: 'Provider' }),
      'Sportmonks',
    );
    await userEvent.click(within(card).getByRole('button', { name: 'Cancel' }));
    expect(card).toHaveTextContent('Provider API-Football');
  });

  it('switches the theme, and the header agrees', async () => {
    renderWithProviders(
      <>
        <AppHeader />
        <SettingsPage />
      </>,
      { route: '/settings' },
    );
    const headerToggle = screen.getByRole('button', { name: 'Dark theme' });
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(headerToggle).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(useUiStore.getState().theme).toBe('dark');
    expect(headerToggle).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(headerToggle);
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  });
});
