import { toCrest, useFollowTargets } from '@/features/following';
import type { CoverTag } from '../types/settings.types';

/** Turns the club and league names a source or creator covers into tags with their crests. */
export const useCoverTags = () => {
  const { targets } = useFollowTargets();
  return (names: string[]): CoverTag[] =>
    names.map((name) => {
      const target = targets.find((t) => t.name === name);
      return { name, crest: target ? toCrest(target) : null };
    });
};
