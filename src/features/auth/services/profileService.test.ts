import { describe, expect, it } from 'vitest';
import { guestSession } from './guestSession';
import { ADMIN_CANT_DELETE, profileService } from './profileService';

describe('profileService on mocks', () => {
  it('gives a guest the guest role, and the mock admin the admin role', async () => {
    expect((await profileService.getMyProfile()).role).toBe('admin');
    guestSession.start();
    expect(await profileService.getMyProfile()).toEqual({ userId: 'guest', role: 'guest' });
  });

  it('erases a guest’s data from this browser, but refuses to delete the admin', async () => {
    await expect(profileService.deleteMyAccount()).rejects.toThrow(ADMIN_CANT_DELETE);

    guestSession.start();
    localStorage.setItem('touchline.guest.follows', '[]');
    await profileService.deleteMyAccount();
    expect(guestSession.isActive()).toBe(false);
    expect(localStorage.getItem('touchline.guest.follows')).toBeNull();
  });
});
