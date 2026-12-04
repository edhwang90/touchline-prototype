import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { guestSession, localUserTable } from './guestSession';

const followSchema = z.object({ target_id: z.string(), followed_at: z.string() });
const mockFollows = [{ user_id: 'mock-user', target_id: 't-1', followed_at: '2026-11-28T16:10:00Z' }];

describe('guestSession', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps a guest’s tables when they sign out, and erases them all on Delete my data', () => {
    const follows = localUserTable('follows', followSchema, mockFollows);
    localStorage.setItem('touchline-ui', '{"state":{"theme":"dark"}}');
    expect(guestSession.isActive()).toBe(false);

    guestSession.start();
    expect(guestSession.isActive()).toBe(true);
    follows.write([{ target_id: 't-2', followed_at: '2026-11-28T17:00:00Z' }]);

    guestSession.stop();
    expect(guestSession.isActive()).toBe(false);
    guestSession.start();
    expect(follows.read()).toEqual([{ target_id: 't-2', followed_at: '2026-11-28T17:00:00Z' }]);

    guestSession.erase();
    expect(guestSession.isActive()).toBe(false);
    guestSession.start();
    expect(follows.read()).toBeNull();
    expect(localStorage.getItem('touchline-ui')).toBe('{"state":{"theme":"dark"}}');
  });

  it('gives the mock admin the mock rows, without user_id, and a guest their own', () => {
    const follows = localUserTable('follows', followSchema, mockFollows);
    expect(follows.read()).toEqual([{ target_id: 't-1', followed_at: '2026-11-28T16:10:00Z' }]);

    guestSession.start();
    expect(follows.read()).toBeNull();
    follows.write([]);
    expect(follows.read()).toEqual([]);

    guestSession.stop();
    expect(follows.read()).toEqual([{ target_id: 't-1', followed_at: '2026-11-28T16:10:00Z' }]);
  });

  it('reads a table it can’t parse as never saved', () => {
    const follows = localUserTable('follows', followSchema, mockFollows);
    guestSession.start();

    localStorage.setItem('touchline.guest.follows', '{not json');
    expect(follows.read()).toBeNull();
    localStorage.setItem('touchline.guest.follows', '[{"target_id":7}]');
    expect(follows.read()).toBeNull();
  });

  it('tells subscribers about every change, including one from another tab', () => {
    const listener = vi.fn();
    const unsubscribe = guestSession.subscribe(listener);

    guestSession.start();
    guestSession.stop();
    guestSession.erase();
    expect(listener).toHaveBeenCalledTimes(3);

    window.dispatchEvent(new StorageEvent('storage', { key: 'touchline.guest' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'touchline-ui' }));
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    guestSession.start();
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('says why it can’t start when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    expect(() => guestSession.start()).toThrow('This browser blocks site data');
    expect(guestSession.isActive()).toBe(false);
  });
});
