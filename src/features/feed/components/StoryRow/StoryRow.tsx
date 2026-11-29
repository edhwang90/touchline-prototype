import { ExternalLink } from 'lucide-react';
//import { Link } from 'react-router';
import { ClubCrest } from '@/components/shared/ClubCrest';
//import { PATHS } from '@/config/paths';
import { useCrest } from '@/features/following';
import { formatStoryDate } from '@/utils';
import type { Story, StoryType } from '../../types/feed.types';
import './StoryRow.scss';

const TYPE_LABEL: Record<StoryType, string> = {
  news: 'News',
  transfer: 'Transfer',
  rumor: 'Rumor',
};

/** Props for StoryRow. */
export interface StoryRowProps {
  story: Story;
  /** Just added by Load more: the row lights up briefly. */
  fresh?: boolean;
}

/** One story in the feed: time, type tag, headline, club, league, source and its rating. */
export const StoryRow = ({ story, fresh = false }: StoryRowProps) => {
  const { day, time } = formatStoryDate(story.publishedAt);
  const rating = story.source.rating;
  const crest = useCrest(story.club);

  return (
    <li className={fresh ? 'story-row story-row-fresh' : 'story-row'}>
      <time className="story-row-time" dateTime={story.publishedAt}>
        <span>{day}</span>
        <span className="story-row-clock">{time}</span>
      </time>
      <div className="story-row-body">
        <div className="story-row-head">
          <span className={`story-row-tag story-row-tag-${story.type}`}>
            {TYPE_LABEL[story.type]}
          </span>
          {story.url ? (
            <a
              className="story-row-headline story-row-link"
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {story.headline}
              <ExternalLink className="story-row-new-tab" size={14} aria-hidden="true" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : (
            <span className="story-row-headline">{story.headline}</span>
          )}
        </div>
        <p className="story-row-meta">
          <span className="story-row-club">
            {crest && <ClubCrest {...crest} size="xs" />}
            {story.club}
          </span>
          <span aria-hidden="true">·</span>
          <span>{story.competition}</span>
          <span aria-hidden="true">·</span>
          <span>{story.source.name}</span>
          <span
            className="story-row-stars"
            role="img"
            aria-label={`Source reliability: ${rating} out of 5 stars`}
          >
            <span className="story-row-stars-on">{'★'.repeat(rating)}</span>
            <span className="story-row-stars-off">{'★'.repeat(5 - rating)}</span>
          </span>
          <span className="story-row-rating" aria-hidden="true">
            {rating}/5
          </span>
          {/* {story.type === 'rumor' && (
            <Link className="story-row-track" to={PATHS.rumors}>
              Track rumor →
            </Link>
          )} */}
        </p>
      </div>
    </li>
  );
};
