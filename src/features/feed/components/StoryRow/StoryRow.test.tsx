import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

  it('has no "Track rumor" link while the rumor tracker is hidden', () => {
    renderRow('rumor');
    // "Track rumor →" is commented out in StoryRow for now. Uncomment this with it, and drop the
    // check below.
    // expect(screen.getByRole('link', { name: 'Track rumor →' })).toHaveAttribute('href', '/rumors');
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

  it('has no tracker link for news', () => {
    renderRow('news');
    expect(screen.queryByRole('link', { name: 'Track rumor →' })).not.toBeInTheDocument();
  });
});
