import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { fixtureOfType } from '../../mocks/fixtures';
import { StoryRow } from './StoryRow';

const renderRow = (type: 'news' | 'transfer' | 'rumour') => {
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
      screen.getByRole('img', { name: `Source reliability: ${story.source.rating} out of 5 stars` }),
    ).toBeInTheDocument();
  });

  it('links rumours to the rumour tracker', () => {
    renderRow('rumour');
    expect(screen.getByRole('link', { name: 'Track rumour →' })).toHaveAttribute('href', '/rumours');
  });

  it('opens the story in a new tab from its headline', () => {
    const story = renderRow('news');
    const link = screen.getByRole('link', { name: story.headline });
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
  });

  it('has no tracker link for news', () => {
    renderRow('news');
    expect(screen.queryByRole('link', { name: 'Track rumour →' })).not.toBeInTheDocument();
  });
});
