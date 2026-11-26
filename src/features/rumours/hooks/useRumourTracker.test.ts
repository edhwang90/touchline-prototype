import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { useRumoursStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { FIXTURE_NOW, rumourThreadFixtures, threadFixture } from '../mocks/fixtures';
import {
  type TrackerUi,
  buildTracker,
  summarizeThread,
  useRumourTracker,
} from './useRumourTracker';

const summary = (id: string) => summarizeThread(threadFixture(id), FIXTURE_NOW, 'UTC');
const ui = (overrides: Partial<TrackerUi> = {}): TrackerUi => ({
  club: null,
  selectedId: null,
  expandedClubs: [],
  ...overrides,
});
const build = (overrides?: Partial<TrackerUi>, targets = followTargetFixtures) =>
  buildTracker(rumourThreadFixtures, targets, ui(overrides), FIXTURE_NOW, 'UTC');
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

  it('takes the stage from the newest report that moved the deal', () => {
    expect(summary('rt-winger').stage).toBe('talks');
    expect(summary('rt-midfielder').stage).toBe('fee_agreed');
    expect(summary('rt-striker').stage).toBe('rumour');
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
  it('groups threads by followed club, newest activity first, three at a time', () => {
    const tracker = build();
    expect(tracker.trackedCount).toBe(10);
    expect(tracker.groups.map((g) => [g.club, g.count, g.moreCount])).toEqual([
      ['Liverpool', 5, 2],
      ['Real Madrid', 5, 2],
    ]);
    expect(titles(tracker.groups[0]?.threads ?? [])).toEqual([
      'Midfielder ahead of January',
      'Young winger from the Eredivisie',
      'Academy goalkeeper loan',
    ]);
  });

  it('shows every thread for an expanded club', () => {
    const tracker = build({ expandedClubs: ['Liverpool'] });
    expect(tracker.groups[0]?.threads).toHaveLength(5);
    expect(tracker.groups[0]?.isExpanded).toBe(true);
    expect(tracker.groups[1]?.threads).toHaveLength(3);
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
    expect(tracker.groups.map((g) => g.club)).toEqual(['Real Madrid']);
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

  it('is empty when no followed club has rumours', () => {
    const tracker = build({}, []);
    expect(tracker.groups).toEqual([]);
    expect(tracker.selected).toBeNull();
  });
});

describe('useRumourTracker', () => {
  beforeEach(() => {
    useRumoursStore.setState({ club: null, selectedId: null, expandedClubs: [] });
  });

  it('loads the mock threads with today’s reports still new', async () => {
    const { result } = renderHook(() => useRumourTracker(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.trackedCount).toBe(10);
    const newThreads = result.current.groups
      .flatMap((g) => g.threads)
      .filter((s) => s.newCount > 0)
      .map((s) => s.thread.id);
    expect(newThreads).toEqual(expect.arrayContaining(['rt-winger', 'rt-midfielder']));
  });
});
