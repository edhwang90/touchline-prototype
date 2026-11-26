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
export const formatStoryDate = (iso: string, timeZone?: string): StoryDate => {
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
};

/** A kick-off split for the Next up date tile. */
export interface KickoffDate {
  /** e.g. "Tue". */
  weekday: string;
  /** Day of the month, e.g. "1". */
  day: string;
  /** e.g. "Dec". */
  month: string;
  /** 24-hour time, e.g. "21:00". */
  time: string;
  /** Calendar days from `now`, e.g. "in 3 days", "tomorrow" or "today". */
  relative: string;
}

/**
 * Calendar days from `now` to `iso`: 0 for today, 1 for tomorrow, -1 for yesterday.
 * Counts midnights crossed in the time zone, not 24-hour periods.
 */
export const calendarDaysFrom = (iso: string, now: Date, timeZone?: string): number => {
  // en-CA formats as YYYY-MM-DD, which Date.parse reads as UTC midnight.
  const calendarDay = (d: Date) =>
    Date.parse(
      new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone,
      }).format(d),
    );
  return Math.round((calendarDay(new Date(iso)) - calendarDay(now)) / 86_400_000);
};

/** Day and short month, e.g. "12 Nov". */
export const formatDayMonth = (iso: string, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone }).format(
    new Date(iso),
  );

/** Calendar days ago: "today", "yesterday", then "16 days ago". */
export const formatDaysAgo = (iso: string, now: Date, timeZone?: string): string =>
  new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' }).format(
    calendarDaysFrom(iso, now, timeZone),
    'day',
  );

/** When something last happened: "14:05 today", "Thu 15:50" within a week, then "12 Nov". */
export const formatLastSeen = (iso: string, now: Date, timeZone?: string): string => {
  const days = -calendarDaysFrom(iso, now, timeZone);
  const { day, time } = formatStoryDate(iso, timeZone);
  if (days <= 0) return `${time} today`;
  if (days < 7) return `${day.split(' ')[0]} ${time}`;
  return formatDayMonth(iso, timeZone);
};

/** Splits a kick-off for the date tile, with how many calendar days away it is. */
export const formatKickoff = (iso: string, now: Date, timeZone?: string): KickoffDate => {
  const date = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).format(date);
  const days = calendarDaysFrom(iso, now, timeZone);

  return {
    weekday: part({ weekday: 'short' }),
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }),
    time: formatStoryDate(iso, timeZone).time,
    relative: new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' }).format(days, 'day'),
  };
};

/** How long ago something happened: "just now" under a minute, then "5 minutes ago". */
export const formatAgo = (iso: string, now: Date): string => {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  return new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' }).format(-minutes, 'minute');
};
