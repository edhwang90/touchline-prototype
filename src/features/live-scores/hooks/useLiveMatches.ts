import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { matchesService } from '../services/matchesService';
import type { Match, ScoreChange } from '../types/liveScores.types';

/** Query keys for matches. */
export const matchesKeys = {
  all: ['matches'] as const,
};

/**
 * Matches for Home, kept current by Realtime. Realtime changes go straight into the query cache.
 * `scoreChange` is the latest score change Realtime pushed, until dismissed.
 */
export const useLiveMatches = () => {
  const queryClient = useQueryClient();
  const [scoreChange, setScoreChange] = useState<ScoreChange | null>(null);
  const query = useQuery({ queryKey: matchesKeys.all, queryFn: matchesService.getMatches });

  useEffect(
    () =>
      matchesService.subscribe((match) => {
        const previous = queryClient.getQueryData<Match[]>(matchesKeys.all) ?? [];
        const old = previous.find((m) => m.id === match.id);
        queryClient.setQueryData<Match[]>(
          matchesKeys.all,
          old
            ? previous.map((m) => (m.id === match.id ? { ...match, pinned: m.pinned } : m))
            : [...previous, match],
        );
        if (old && (old.home.score !== match.home.score || old.away.score !== match.away.score)) {
          setScoreChange({
            matchId: match.id,
            before: { home: old.home.score ?? 0, away: old.away.score ?? 0 },
            receivedAt: new Date().toISOString(),
          });
        }
      }),
    [queryClient],
  );

  return {
    matches: query.data ?? [],
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
    scoreChange,
    dismissScoreChange: () => setScoreChange(null),
  } as const;
};

/**
 * Pins or unpins a match, confirmed with a toast that names it. The panel updates straight away
 * and rolls back if saving fails.
 */
export const usePinMatch = () => {
  const queryClient = useQueryClient();
  const nameOf = (id: string) => {
    const match = queryClient.getQueryData<Match[]>(matchesKeys.all)?.find((m) => m.id === id);
    return match ? `${match.home.name} v ${match.away.name}` : 'that match';
  };
  return useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) =>
      matchesService.setPinned(id, pinned),
    onMutate: async ({ id, pinned }) => {
      await queryClient.cancelQueries({ queryKey: matchesKeys.all });
      const previous = queryClient.getQueryData<Match[]>(matchesKeys.all);
      queryClient.setQueryData<Match[]>(matchesKeys.all, (matches) =>
        matches?.map((m) => (m.id === id ? { ...m, pinned } : m)),
      );
      return { previous };
    },
    onSuccess: (_, { id, pinned }) =>
      toast.success(`${pinned ? 'Pinned' : 'Unpinned'} ${nameOf(id)}`),
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(matchesKeys.all, context?.previous);
      toast.error('Couldn’t save that change. Try again.');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: matchesKeys.all }),
  });
};
