// The admin's magic-link sign-in, guests in this browser, the session, the user's role, and
// deleting accounts and guest data (see Decisions in CLAUDE.md).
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
export { guestSession, isGuest, isLocalUser, localUserTable } from './services/guestSession';
export type { LocalUserTable, LocalUserTableName } from './services/guestSession';
export type { AuthSnapshot, AuthStatus, Profile, UserRole } from './types/auth.types';
