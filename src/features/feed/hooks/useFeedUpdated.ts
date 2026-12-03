import { useEffect, useState } from 'react';
import { type ClockFormat, useUiStore } from '@/store';

/** How often ingest-feeds runs: at :00, :15, :30 and :45. */
export const FEED_UPDATE_MINUTES = 15;

const STEP_MS = FEED_UPDATE_MINUTES * 60 * 1000;

/** The most recent quarter hour at or before `now`: when ingest-feeds last ran. */
export const lastFeedUpdate = (now: Date): Date =>
  new Date(Math.floor(now.getTime() / STEP_MS) * STEP_MS);

// A run takes a moment to write its stories, so Home waits a minute after it.
const RUN_SETTLE_MS = 60 * 1000;

/** When Home next refetches the feed: a minute after the next ingest-feeds run, after `now`. */
export const nextFeedRefresh = (now: Date): Date =>
  new Date(
    lastFeedUpdate(new Date(now.getTime() - RUN_SETTLE_MS)).getTime() + STEP_MS + RUN_SETTLE_MS,
  );

/** For a query's refetchInterval: how long until `nextFeedRefresh`. */
export const msToFeedRefresh = (): number => nextFeedRefresh(new Date()).getTime() - Date.now();

/** "08:45" on a 24-hour clock, "07:00 am" on a 12-hour one, in `timeZone` (default: the device's). */
export const formatUpdateTime = (date: Date, clock: ClockFormat, timeZone?: string): string =>
  clock === '12h'
    ? new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone,
      })
        .format(date)
        // Some browsers put a narrow no-break space before AM/PM.
        .replace(/\s+/g, ' ')
        .toLowerCase()
    : new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone,
      }).format(date);

/**
 * "Last updated 08:45, in 15 minute intervals", in the Appearance clock and time zone, kept
 * current as the clock moves.
 * shortcut: worked out from the schedule, not the last real run, so a failed run isn't shown;
 * store each run's time where the app can read it if that matters.
 */
export const useFeedUpdated = (): string => {
  const clock = useUiStore((state) => state.clock);
  const timeZone = useUiStore((state) => state.timeZone);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const time = formatUpdateTime(lastFeedUpdate(now), clock, timeZone ?? undefined);
  return `Last updated ${time}, in ${FEED_UPDATE_MINUTES} minute intervals`;
};
