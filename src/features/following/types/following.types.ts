import type { z } from 'zod';
import type { ClubCrestProps } from '@/components/shared/ClubCrest';
import type { followTargetSchema } from '../schemas/followTarget.schema';

/** A club or league in the catalog, followed or not. */
export type FollowTarget = z.infer<typeof followTargetSchema>;

/** What a crest needs to draw itself. */
export type Crest = Pick<ClubCrestProps, 'code' | 'kind' | 'tone'>;

/** One item in the Following rail. */
export interface RailItem {
  name: string;
  crest: Crest;
  /** Followed since the app loaded: tagged NEW. */
  isNew: boolean;
  /** In the Home feed; false when the rail hides it. */
  showing: boolean;
}

/** One suggestion in the Follow modal. */
export interface FollowSuggestion {
  id: string;
  name: string;
  /** e.g. "Club · Premier League" or "League · Italy". */
  kindLabel: string;
  /** Already followed: the modal offers Unfollow instead of Follow. */
  followed: boolean;
}
