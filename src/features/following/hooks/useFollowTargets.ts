import { useQuery } from '@tanstack/react-query';
import { followingService } from '../services/followingService';
import type { Crest, FollowTarget } from '../types/following.types';

/** Query keys for follows. */
export const followingKeys = {
  all: ['following'] as const,
};

/** Crest for a catalog entry: clubs keep their colour, leagues turn accent once followed. */
export const toCrest = (target: FollowTarget): Crest => {
  if (target.kind === 'league') {
    return { code: target.code, kind: 'league', tone: target.followedAt ? 'accent' : 'neutral' };
  }
  return { code: target.code, kind: 'club', tone: target.crestTone };
};

/** Every club and league in the catalog, followed or not. */
export const useFollowTargets = () => {
  const query = useQuery({ queryKey: followingKeys.all, queryFn: followingService.getTargets });
  return {
    targets: query.data ?? [],
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
  } as const;
};

/** The crest for a club or league name, or undefined when it isn't in the catalog. */
export const useCrest = (name: string): Crest | undefined => {
  const { targets } = useFollowTargets();
  const target = targets.find((t) => t.name === name);
  return target && toCrest(target);
};
