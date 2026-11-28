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

/**
 * The Follow modal: open state, the search text, and following or unfollowing. Before a search it
 * lists every league; a search lists matching clubs and leagues. Followed ones are included, so
 * they can be unfollowed here.
 */
export const useFollowModal = () => {
  const isOpen = useUiStore((state) => state.followModalOpen);
  const setOpen = useUiStore((state) => state.setFollowModalOpen);
  const [query, setQuery] = useState('');
  const { targets } = useFollowTargets();
  const followMutation = useFollow();
  const unfollowMutation = useUnfollow();

  const needle = query.trim().toLowerCase();
  const nameMatches = (s: FollowSuggestion) => s.name.toLowerCase().includes(needle);
  const toSuggestion = (t: (typeof targets)[number]): FollowSuggestion => ({
    id: t.id,
    name: t.name,
    kindLabel: `${t.kind === 'club' ? 'Club' : 'League'} · ${t.detail}`,
    followed: t.followedAt !== null,
  });
  const suggestions: FollowSuggestion[] = needle
    ? targets
        .map(toSuggestion)
        .filter((s) => `${s.name} ${s.kindLabel}`.toLowerCase().includes(needle))
        // Name matches first, so searching a league's name finds the league before its clubs.
        .toSorted((a, b) => Number(nameMatches(b)) - Number(nameMatches(a)))
        .slice(0, MAX_SUGGESTIONS)
    : // Before a search: every league in the catalog.
      targets.filter((t) => t.kind === 'league').map(toSuggestion);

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
    unfollow: (id: string) => unfollowMutation.mutate(id),
  };
};
