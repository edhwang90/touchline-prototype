// Sign-in by magic link, the session, and the signed-in user's role (see Decisions in CLAUDE.md).
export { useAuth } from './hooks/useAuth';
export { profileKeys, useRole } from './hooks/useRole';
export { useSignIn } from './hooks/useSignIn';
export { USER_ROLES } from './schemas/profile.schema';
export { MOCK_USER_ID } from './services/authService';
export type { AuthSnapshot, AuthStatus, Profile, UserRole } from './types/auth.types';
