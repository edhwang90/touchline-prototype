import { describe, expect, it } from 'vitest';
import { matchesService } from './matchesService';

const pinned = async () =>
  (await matchesService.getMatches()).filter((m) => m.pinned).map((m) => m.id);

describe('matchesService on mocks', () => {
  it('pins and unpins for the user, and pinning twice is the same as once', async () => {
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che']);

    await matchesService.setPinned('m-int-juv', true);
    await matchesService.setPinned('m-int-juv', true);
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che', 'm-int-juv']);

    await matchesService.setPinned('m-int-juv', false);
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che']);
  });
});
