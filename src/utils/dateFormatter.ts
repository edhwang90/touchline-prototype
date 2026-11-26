/** A timestamp split into the two lines shown beside a story. */
export interface StoryDate {
  /** Short day, e.g. "Sat 28 Nov". */
  day: string;
  /** 24-hour time, e.g. "17:21". */
  time: string;
}

/**
 * Splits an ISO timestamp into a short day and a 24-hour time.
 * Uses the user's time zone unless one is given (tests pass "UTC").
 */
export function formatStoryDate(iso: string, timeZone?: string): StoryDate {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  })
    .format(date)
    .replace(',', '');
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
  return { day, time };
}
