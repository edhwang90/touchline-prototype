// Sign-in by magic link, the session, the signed-in user's role, and deleting accounts
// (see Decisions in CLAUDE.md).
export { useAuth } from './hooks/useAuth';
export {
  CONFIRM_WORD,
  guestCountLabel,
  useClearUsers,
  useDeleteAccount,
} from './hooks/useDeleteAccounts';
export type { ClearUsersState, TypedConfirmState } from './hooks/useDeleteAccounts';
export { profileKeys, useRole } from './hooks/useRole';
export { useSignIn } from './hooks/useSignIn';
export { useSignOut } from './hooks/useSignOut';
export type { SignOutState } from './hooks/useSignOut';
export { USER_ROLES } from './schemas/profile.schema';
export { MOCK_USER_ID } from './services/authService';
export type { AuthSnapshot, AuthStatus, Profile, UserRole } from './types/auth.types';
