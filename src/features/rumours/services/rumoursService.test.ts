import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { newsSourcesService } from '@/features/settings';
import { summarizeThread } from '../hooks/useRumourTracker';
import { rumoursService } from './rumoursService';

const winger = async () => {
  const thread = (await rumoursService.getThreads()).find((t) => t.id === 'rt-winger');
  if (!thread) throw new Error('No rt-winger');
  return {
    reports: thread.reports.length,
    confidence: summarizeThread(thread, new Date()).confidence,
  };
};

describe('rumoursService', () => {
  it('rates reports the user’s way, so their rating moves confidence, and never hides reports', async () => {
    const blog = (await newsSourcesService.getSources()).find((s) => s.id === 'ns-blog');
    if (!blog) throw new Error('No ns-blog');
    const listed = { enabled: blog.enabled, rating: blog.rating, addedAt: blog.addedAt };
    expect(await winger()).toEqual({ reports: 5, confidence: 2.4 });

    await newsSourcesService.update('ns-blog', { ...listed, rating: 5 });
    expect(await winger()).toEqual({ reports: 5, confidence: 3.6 });

    // Switched off still counts at the user's rating.
    await newsSourcesService.update('ns-blog', { ...listed, enabled: false, rating: 5 });
    expect(await winger()).toEqual({ reports: 5, confidence: 3.6 });

    // Not in their list: the catalog's default rating (2 stars) applies.
    await newsSourcesService.update('ns-blog', { ...listed, rating: 5, addedAt: null });
    expect(await winger()).toEqual({ reports: 5, confidence: 2.4 });

    await newsSourcesService.update('ns-blog', listed);
  });

  it('rates a guest’s reports by the guest’s list, not the admin’s', async () => {
    guestSession.start();
    const blog = (await newsSourcesService.getSources()).find((s) => s.id === 'ns-blog');
    if (!blog) throw new Error('No ns-blog');
    await newsSourcesService.update('ns-blog', { ...blog, rating: 5 });
    expect(await winger()).toEqual({ reports: 5, confidence: 3.6 });

    guestSession.stop();
    expect(await winger()).toEqual({ reports: 5, confidence: 2.4 });
  });
});
