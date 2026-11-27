import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import { guestSession } from '../services/guestSession';
import { useAuth } from './useAuth';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAuth', () => {
  // A session check that hasn't answered yet, as Supabase is on first load.
  const neverAnswers = () => vi.spyOn(authService, 'subscribe').mockReturnValue(() => undefined);

  it('knows a guest straight away, before the session check answers', () => {
    neverAnswers();
    guestSession.start();
    expect(renderHook(() => useAuth()).result.current.status).toBe('guest');
  });

  it('waits for the session check when no guest is in', () => {
    neverAnswers();
    expect(renderHook(() => useAuth()).result.current.status).toBe('loading');
  });
});
