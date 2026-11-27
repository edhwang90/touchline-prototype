import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useUiStore } from '@/store';
import { followingService } from '../services/followingService';
import type { FollowSuggestion } from '../types/following.types';
import { followingKeys, useFollowTargets } from './useFollowTargets';

/** Suggestions shown at once in the Follow modal. */
export const MAX_SUGGESTIONS = 5;

/** Follows a club or league by id, then refreshes follows. */
export const useFollow = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: followingService.follow,
    onSettled: () => queryClient.invalidateQueries({ queryKey: followingKeys.all }),
  });
};

/** Unfollows a club or league by id, then refreshes follows. */
export const useUnfollow = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: followingService.unfollow,
    onSettled: () => queryClient.invalidateQueries({ queryKey: followingKeys.all }),
  });
};

/** The Follow modal: open state, the search text, matching suggestions and the follow action. */
export const useFollowModal = () => {
  const isOpen = useUiStore((state) => state.followModalOpen);
  const setOpen = useUiStore((state) => state.setFollowModalOpen);
  const [query, setQuery] = useState('');
  const { targets } = useFollowTargets();
  const followMutation = useFollow();

  const needle = query.trim().toLowerCase();
  const nameMatches = (s: FollowSuggestion) => s.name.toLowerCase().includes(needle);
  const suggestions: FollowSuggestion[] = targets
    .filter((t) => t.followedAt === null)
    .map((t) => ({
      id: t.id,
      name: t.name,
      kindLabel: `${t.kind === 'club' ? 'Club' : 'League'} · ${t.detail}`,
    }))
    .filter((s) => !needle || `${s.name} ${s.kindLabel}`.toLowerCase().includes(needle))
    // Name matches first, so searching a league's name finds the league before its clubs.
    .toSorted((a, b) => Number(nameMatches(b)) - Number(nameMatches(a)))
    .slice(0, MAX_SUGGESTIONS);

  return {
    isOpen,
    query,
    suggestions,
    open: () => setOpen(true),
    close: () => {
      setOpen(false);
      setQuery('');
    },
    setQuery,
    follow: (id: string) => {
      followMutation.mutate(id);
      setQuery('');
    },
  };
};
