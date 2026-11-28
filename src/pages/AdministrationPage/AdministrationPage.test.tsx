import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AdministrationPage } from './AdministrationPage';

describe('AdministrationPage', () => {
  beforeEach(() => {
    useSettingsStore.setState((state) => ({ pages: { ...state.pages, feedback: 0 } }));
  });

  it('shows the Feedback dashboard from the feedback sheet', async () => {
    renderWithProviders(<AdministrationPage />, { route: '/administration' });
    expect(screen.getByRole('heading', { level: 1, name: 'Administration' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Feedback' })).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Feedback at a glance' })).toHaveTextContent(
      'Responses14',
    );
    expect(screen.getByRole('region', { name: 'Written responses' })).toBeInTheDocument();
  });
});
