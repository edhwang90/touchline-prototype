import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { matchesService } from '../services/matchesService';
import type { Match } from '../types/liveScores.types';

/** Query keys for matches. */
export const matchesKeys = {
  all: ['matches'] as const,
};

/** Matches for Home, kept current by Realtime. Realtime changes go straight into the query cache. */
export const useLiveMatches = () => {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: matchesKeys.all, queryFn: matchesService.getMatches });

  useEffect(
    () =>
      matchesService.subscribe((match) =>
        queryClient.setQueryData<Match[]>(matchesKeys.all, (previous = []) =>
          previous.some((m) => m.id === match.id)
            ? previous.map((m) => (m.id === match.id ? match : m))
            : [...previous, match],
        ),
      ),
    [queryClient],
  );

  return {
    matches: query.data ?? [],
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
  } as const;
};
