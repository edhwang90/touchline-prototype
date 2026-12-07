import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { rumorsKeys } from '@/features/rumors';
import { renderWithProviders } from '@/test/renderWithProviders';
import { fixtureOfType } from '../../mocks/fixtures';
import { StoryRow } from './StoryRow';

const renderRow = (type: 'news' | 'transfer' | 'rumor') => {
  const story = fixtureOfType(type);
  renderWithProviders(
    <ol>
      <StoryRow story={story} />
    </ol>,
  );
  return story;
};

describe('StoryRow', () => {
  it('shows the headline, club, league and source', () => {
    const story = renderRow('news');
    expect(screen.getByText(story.headline)).toBeInTheDocument();
    expect(screen.getByText(story.club)).toBeInTheDocument();
    expect(screen.getByText(story.source.name)).toBeInTheDocument();
  });

  it('describes the source rating for screen readers', () => {
    const story = renderRow('transfer');
    expect(
      screen.getByRole('img', {
        name: `Source reliability: ${story.source.rating} out of 5 stars`,
      }),
    ).toBeInTheDocument();
  });

  it('links rumors to their thread in the rumor tracker', async () => {
    const story = renderRow('rumor');
    expect(await screen.findByRole('link', { name: 'Track rumor →' })).toHaveAttribute(
      'href',
      `/rumors?report=${encodeURIComponent(story.url!)}`,
    );
  });

  it('says the thread is initiating, with no link, for a rumor no thread has yet', async () => {
    const story = { ...fixtureOfType('rumor'), url: 'https://example.com/untracked' };
    renderWithProviders(
      <ol>
        <StoryRow story={story} />
      </ol>,
    );
    expect(await screen.findByText('Rumor thread initiating')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Track rumor →' })).not.toBeInTheDocument();
  });

  it('shows neither while the threads load', () => {
    renderRow('rumor');
    expect(screen.queryByText('Rumor thread initiating')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Track rumor →' })).not.toBeInTheDocument();
  });

  it('opens the story in a new tab from its headline, and says so', () => {
    const story = renderRow('news');
    const link = screen.getByRole('link', { name: `${story.headline} (opens in a new tab)` });
    expect(link).toHaveAttribute('href', 'https://www.google.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows a plain headline when the story has no link', () => {
    const story = { ...fixtureOfType('news'), url: null };
    renderWithProviders(
      <ol>
        <StoryRow story={story} />
      </ol>,
    );
    expect(screen.getByText(story.headline)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: story.headline })).not.toBeInTheDocument();
    expect(screen.queryByText(/opens in a new tab/)).not.toBeInTheDocument();
  });

  it('has no tracker link or initiating note for news', async () => {
    const { queryClient } = renderWithProviders(
      <ol>
        <StoryRow story={fixtureOfType('news')} />
      </ol>,
    );
    await waitFor(() => expect(queryClient.getQueryState(rumorsKeys.all)?.status).toBe('success'));
    expect(screen.queryByRole('link', { name: 'Track rumor →' })).not.toBeInTheDocument();
    expect(screen.queryByText('Rumor thread initiating')).not.toBeInTheDocument();
  });
});
