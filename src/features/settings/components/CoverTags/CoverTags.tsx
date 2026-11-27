import { ClubCrest } from '@/components/shared/ClubCrest';
import type { CoverTag } from '../../types/settings.types';
import './CoverTags.scss';

/** Props for CoverTags. */
export interface CoverTagsProps {
  tags: CoverTag[];
}

/** Small crest-and-name pills for the clubs and leagues a source or creator covers. */
export const CoverTags = ({ tags }: CoverTagsProps) => {
  return tags.map((tag) => (
    <span key={tag.name} className="cover-tags-tag">
      {tag.crest && <ClubCrest {...tag.crest} size="xs" />}
      {tag.name}
    </span>
  ));
};
