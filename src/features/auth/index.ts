// Sign-in by magic link, the session, and the signed-in user's role (see Decisions in CLAUDE.md).
export { useAuth } from './hooks/useAuth';
export { useSignIn } from './hooks/useSignIn';
export { MOCK_USER_ID } from './services/authService';
export type { AuthSnapshot, AuthStatus } from './types/auth.types';
