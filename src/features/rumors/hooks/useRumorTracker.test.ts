import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { useRumorsStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { FIXTURE_NOW, rumorThreadFixtures, threadFixture } from '../mocks/fixtures';
import type { RumorReport } from '../types/rumors.types';
import { type TrackerUi, buildTracker, summarizeThread, useRumorTracker } from './useRumorTracker';

const summary = (id: string) => summarizeThread(threadFixture(id), FIXTURE_NOW, 'UTC');
const ui = (overrides: Partial<TrackerUi> = {}): TrackerUi => ({
  club: null,
  selectedId: null,
  showAll: false,
  ...overrides,
});
const build = (overrides?: Partial<TrackerUi>, targets = followTargetFixtures) =>
  buildTracker(rumorThreadFixtures, targets, ui(overrides), FIXTURE_NOW, 'UTC');
const titles = (threads: { thread: { title: string } }[]) => threads.map((s) => s.thread.title);

describe('summarizeThread', () => {
  it('weights confidence by source rating, counting denials against the move', () => {
    expect(summary('rt-winger').confidence).toBe(2.4);
    expect(summary('rt-cb').confidence).toBe(2);
    expect(summary('rt-fullback').confidence).toBe(3.3);
  });

  it('gives full confidence once the deal is confirmed', () => {
    expect(summary('rt-midfielder').confidence).toBe(5);
    expect(summary('rt-keeper').confidence).toBe(5);
  });

  it('takes the stage from the furthest any report moved the deal', () => {
    expect(summary('rt-winger').stage).toBe('talks');
    expect(summary('rt-midfielder').stage).toBe('fee_agreed');
    expect(summary('rt-striker').stage).toBe('rumor');
  });

  it('keeps the stage when a later report only reaches an earlier one', () => {
    const winger = threadFixture('rt-winger');
    const stillInterested: RumorReport = {
      ...winger.reports[0]!,
      id: 'rr-winger-6',
      publishedAt: '2026-11-28T16:30:00Z',
      movedTo: 'interest',
      claim: 'Liverpool still interested in the winger.',
    };
    const thread = { ...winger, reports: [stillInterested, ...winger.reports] };
    expect(summarizeThread(thread, FIXTURE_NOW, 'UTC').stage).toBe('talks');
  });

  it('counts reports per week, oldest to newest, and today’s reports as new', () => {
    const winger = summary('rt-winger');
    expect(winger.weeklyCounts).toEqual([0, 1, 1, 3]);
    expect(winger.newCount).toBe(1);
    expect(summary('rt-fullback').newCount).toBe(0);
  });

  it('knows the first and last report', () => {
    const winger = summary('rt-winger');
    expect(winger.firstReport.source.name).toBe('Transfer blog');
    expect(winger.firstReport.publishedAt).toBe('2026-11-12T20:00:00Z');
    expect(winger.lastReport.publishedAt).toBe('2026-11-28T14:05:00Z');
  });
});

describe('buildTracker', () => {
  it('lists threads from every followed club together, newest activity first, six at a time', () => {
    const tracker = build();
    expect(tracker.trackedCount).toBe(10);
    expect(tracker.moreCount).toBe(4);
    expect(titles(tracker.threads)).toEqual([
      'Midfielder ahead of January',
      'Young winger from the Eredivisie',
      'Teenage Brazilian midfielder',
      'Full-back linked with a summer move',
      'Academy goalkeeper loan',
      'Young winger loan',
    ]);
  });

  it('lists every thread after Show more', () => {
    expect(build({ showAll: true }).threads).toHaveLength(10);
  });

  it('has an All followed chip, then one chip per followed club with its count', () => {
    expect(build().chips.map((c) => [c.label, c.count, c.isSelected])).toEqual([
      ['All followed', 10, true],
      ['Liverpool', 5, false],
      ['Real Madrid', 5, false],
    ]);
  });

  it('narrows to the picked club', () => {
    const tracker = build({ club: 'Real Madrid' });
    expect(tracker.trackedCount).toBe(5);
    expect(new Set(tracker.threads.map((s) => s.thread.club))).toEqual(new Set(['Real Madrid']));
    expect(tracker.moreCount).toBe(0);
    expect(tracker.chips.find((c) => c.isSelected)?.label).toBe('Real Madrid');
  });

  it('selects the first listed thread until one is picked', () => {
    expect(build().selected?.thread.id).toBe('rt-midfielder');
    expect(build({ selectedId: 'rt-cb' }).selected?.thread.id).toBe('rt-cb');
  });

  it('falls back when the selected thread is filtered out', () => {
    const tracker = build({ club: 'Real Madrid', selectedId: 'rt-winger' });
    expect(tracker.selected?.thread.club).toBe('Real Madrid');
  });

  it('leaves out clubs you don’t follow', () => {
    const unfollowedMadrid = followTargetFixtures.map((t) =>
      t.name === 'Real Madrid' ? { ...t, followedAt: null } : t,
    );
    const tracker = build({ club: 'Real Madrid' }, unfollowedMadrid);
    expect(tracker.club).toBeNull();
    expect(tracker.chips.map((c) => c.label)).toEqual(['All followed', 'Liverpool']);
    expect(tracker.trackedCount).toBe(5);
  });

  it('is empty when no followed club has rumors', () => {
    const tracker = build({}, []);
    expect(tracker.threads).toEqual([]);
    expect(tracker.selected).toBeNull();
  });
});

describe('useRumorTracker', () => {
  beforeEach(() => {
    useRumorsStore.setState({ club: null, selectedId: null, showAll: false });
  });

  it('loads the mock threads with today’s reports still new', async () => {
    const { result } = renderHook(() => useRumorTracker(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.trackedCount).toBe(10);
    const newThreads = result.current.threads.filter((s) => s.newCount > 0).map((s) => s.thread.id);
    expect(newThreads).toEqual(expect.arrayContaining(['rt-winger', 'rt-midfielder']));
  });
});
