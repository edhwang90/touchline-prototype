import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRumorsStore, useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { RumorsPage } from './RumorsPage';

describe('RumorsPage', () => {
  beforeEach(() => {
    useRumorsStore.setState({ club: null, selectedId: null, showAll: false });
    useUiStore.setState({ followModalOpen: false });
  });

  it('lists tracked threads and opens the newest one', async () => {
    renderWithProviders(<RumorsPage />, { route: '/rumors' });
    expect(await screen.findByText('10 tracked')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Midfielder ahead of January' }),
    ).toBeInTheDocument();
  });

  it('shows a thread when it is picked', async () => {
    renderWithProviders(<RumorsPage />, { route: '/rumors' });
    await userEvent.click(
      await screen.findByRole('button', { name: /Young winger from the Eredivisie/ }),
    );
    expect(
      screen.getByRole('heading', { level: 2, name: 'Young winger from the Eredivisie' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('img', { name: 'Confidence 2.4 out of 5' }),
    ).toBeInTheDocument();
  });

  it('shows the rest behind Show more', async () => {
    renderWithProviders(<RumorsPage />, { route: '/rumors' });
    const list = await screen.findByRole('list', { name: 'Rumors' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    await userEvent.click(screen.getByRole('button', { name: 'Show 4 more' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);
  });

  it('filters to one club', async () => {
    renderWithProviders(<RumorsPage />, { route: '/rumors' });
    await userEvent.click(await screen.findByRole('button', { name: 'Real Madrid 5' }));
    expect(screen.getByText('5 tracked')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Rumors' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(within(list).queryByText('Liverpool')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Show/ })).not.toBeInTheDocument();
  });

  it('opens the Follow modal', async () => {
    renderWithProviders(<RumorsPage />, { route: '/rumors' });
    await userEvent.click(await screen.findByRole('button', { name: 'Follow a club or league' }));
    expect(screen.getByRole('dialog', { name: 'Follow a club or league' })).toBeInTheDocument();
  });
});
