import { describe, expect, it, vi } from 'vitest';
import type { AuthSnapshot } from '../types/auth.types';
import { authService, MOCK_USER_ID } from './authService';
import { guestSession } from './guestSession';

describe('authService on mocks', () => {
  it('is a guest while one is in, and the mock admin again once they sign out', async () => {
    const listener = vi.fn<(snapshot: AuthSnapshot) => void>();
    const unsubscribe = authService.subscribe(listener);
    expect(listener).toHaveBeenLastCalledWith({ status: 'signed-in', userId: MOCK_USER_ID });

    authService.continueAsGuest();
    expect(listener).toHaveBeenLastCalledWith({ status: 'guest', userId: null });

    await authService.signOut();
    expect(listener).toHaveBeenLastCalledWith({ status: 'signed-in', userId: MOCK_USER_ID });
    expect(guestSession.isActive()).toBe(false);
    unsubscribe();
  });
});
