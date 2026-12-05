import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { guestSession } from '@/features/auth';
import { newsSourceFixtures, newsSourcesService } from '@/features/settings';
import { summarizeThread } from '../hooks/useRumorTracker';
import threadRows from '../mocks/rumorThreads.json';
import {
  type ThreadWithReportsRow,
  rumorsService,
  toRumorThread,
  withUserRatings,
} from './rumorsService';

const winger = async () => {
  const thread = (await rumorsService.getThreads()).find((t) => t.id === 'rt-winger');
  if (!thread) throw new Error('No rt-winger');
  return {
    reports: thread.reports.length,
    confidence: summarizeThread(thread, new Date()).confidence,
  };
};

/** The winger thread, with its newest report linking to `url`. */
const wingerLinkingTo = (url: string) => {
  const row = (threadRows as ThreadWithReportsRow[])[0]!;
  const [newest, ...rest] = row.rumor_reports;
  return toRumorThread(
    withUserRatings({ ...row, rumor_reports: [{ ...newest!, url }, ...rest] }, newsSourceFixtures),
  );
};

describe('toRumorThread', () => {
  it('keeps each report’s article link', () => {
    const thread = wingerLinkingTo('https://transferblog.example/winger-again');
    expect(thread.reports[0]?.url).toBe('https://transferblog.example/winger-again');
  });

  it('refuses a report link that isn’t http(s)', () => {
    expect(() => wingerLinkingTo('javascript:alert(1)')).toThrow(ZodError);
    expect(() => wingerLinkingTo('ftp://transferblog.example/winger')).toThrow(ZodError);
  });
});

describe('rumorsService', () => {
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
