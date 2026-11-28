import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AdministrationPage } from './AdministrationPage';

describe('AdministrationPage', () => {
  it('shows the Feedback dashboard from the feedback sheet', async () => {
    renderWithProviders(<AdministrationPage />, { route: '/administration' });
    expect(screen.getByRole('heading', { level: 1, name: 'Administration' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Feedback' })).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Feedback at a glance' })).toHaveTextContent(
      'Responses14',
    );
    expect(
      screen.getByRole('figure', { name: 'What are you most interested in, regarding soccer?' }),
    ).toBeInTheDocument();
  });
});
