import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import type { CreatorToAdd } from './creatorsService';
import { creatorsService, initialsOf } from './creatorsService';

const followedAt = async (id: string) =>
  (await creatorsService.getCreators()).find((c) => c.id === id)?.followedAt;

const followedBy = async (service: typeof creatorsService) =>
  (await service.getCreators()).filter((c) => c.followedAt).map((c) => c.id);

const ANFIELD_HOUR: CreatorToAdd = {
  feedUrl: 'https://feeds.example.com/anfield-hour',
  name: 'The Anfield Hour',
  platform: 'podcast',
  handle: 'Liverpool Echo',
  about: null,
  stat: '1 episode',
  freshness: 'New episode today',
  foundVia: 'Apple Podcasts',
  covers: ['Liverpool'],
};

describe('initialsOf', () => {
  it('takes the first letters of the first two words, skipping a leading "The"', () => {
    expect(initialsOf('Kop End Weekly')).toBe('KE');
    expect(initialsOf('The Anfield Wrap')).toBe('AW');
    expect(initialsOf("Walk On: The Athletic FC's Liverpool show")).toBe('WO');
    expect(initialsOf('talkSPORT')).toBe('T');
    expect(initialsOf('The')).toBe('T');
    expect(initialsOf('1. FC Köln')).toBe('1F');
    expect(initialsOf('élan vital')).toBe('ÉV');
  });

  it('falls back to the first two characters, and never passes three', () => {
    expect(initialsOf('!?!')).toBe('!?');
    expect(initialsOf('ß ß')).toBe('SSS');
  });
});

describe('creatorsService on mocks', () => {
  it('follows and unfollows for the user, and following twice keeps the first follow', async () => {
    expect(await followedAt('cr-bulletin')).toBeNull();

    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T10:00:00Z');
    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T11:00:00Z');
    expect(await followedAt('cr-bulletin')).toBe('2026-11-28T10:00:00Z');

    await creatorsService.setFollowedAt('cr-bulletin', null);
    expect(await followedAt('cr-bulletin')).toBeNull();
  });

  it('keeps a guest’s follows in this browser and leaves the mock admin’s alone', async () => {
    const admins = await followedBy(creatorsService);
    guestSession.start();
    expect(await followedBy(creatorsService)).toEqual([]);

    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-28T10:00:00Z');
    await creatorsService.setFollowedAt('cr-beat', '2026-11-28T10:01:00Z');
    await creatorsService.setFollowedAt('cr-beat', null);
    expect(await followedAt('cr-bulletin')).toBe('2026-11-28T10:00:00Z');

    // A fresh copy of the service has nothing in memory, so it reads them from storage.
    vi.resetModules();
    const fresh = await import('./creatorsService');
    expect(await followedBy(fresh.creatorsService)).toEqual(['cr-bulletin']);

    guestSession.stop();
    expect(await followedBy(creatorsService)).toEqual(admins);
  });

  it('keeps a guest’s own creators in this browser, after the catalog, and unfollowing deletes one', async () => {
    guestSession.start();
    await creatorsService.addOwn(ANFIELD_HOUR);
    // Adding the same feed again does nothing.
    await creatorsService.addOwn({ ...ANFIELD_HOUR, name: 'Another name' });
    const creators = await creatorsService.getCreators();
    const own = creators.at(-1);
    expect(creators.filter((c) => c.kind === 'own')).toEqual([own]);
    expect(own).toMatchObject({
      kind: 'own',
      feedUrl: ANFIELD_HOUR.feedUrl,
      name: 'The Anfield Hour',
      initials: 'AH',
      platform: 'podcast',
      handle: 'Liverpool Echo',
      foundVia: 'Apple Podcasts',
      covers: ['Liverpool'],
      suggested: false,
    });
    expect(own?.id).toMatch(/^own:/);
    expect(own?.followedAt).not.toBeNull();
    expect(JSON.parse(localStorage.getItem('touchline.guest.own-creators') ?? '[]')).toHaveLength(
      1,
    );

    // Following an own creator again changes nothing. Unfollowing deletes it.
    await creatorsService.setFollowedAt(own!.id, '2026-12-01T10:00:00Z');
    expect(await followedAt(own!.id)).toBe(own?.followedAt);
    await creatorsService.setFollowedAt(own!.id, null);
    expect((await creatorsService.getCreators()).some((c) => c.kind === 'own')).toBe(false);
    expect(localStorage.getItem('touchline.guest.own-creators')).toBe('[]');
    guestSession.stop();
  });

  it('adds a result the admin follows to the catalog once, and follows it', async () => {
    const before = (await creatorsService.getCreators()).length;
    await creatorsService.addToCatalog(ANFIELD_HOUR);
    await creatorsService.addToCatalog(ANFIELD_HOUR);
    const creators = await creatorsService.getCreators();
    expect(creators).toHaveLength(before + 1);
    const added = creators.find((c) => c.feedUrl === ANFIELD_HOUR.feedUrl);
    expect(added).toMatchObject({
      kind: 'catalog',
      name: 'The Anfield Hour',
      initials: 'AH',
      handle: 'Liverpool Echo',
      foundVia: 'Apple Podcasts',
      covers: ['Liverpool'],
      suggested: true,
      about: null,
      stat: null,
    });
    expect(added?.followedAt).not.toBeNull();

    // Unfollowing leaves it in the catalog, for anyone to follow.
    await creatorsService.setFollowedAt(added!.id, null);
    expect(await followedAt(added!.id)).toBeNull();
  });
});
