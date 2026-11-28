import { z } from 'zod';
import { env } from '@/config/env';

// Everything a guest owns starts with this prefix, so erase() finds it all.
// 'touchline.guest' is 'active' while a guest is in. 'touchline.guest.<table>' holds that table.
const PREFIX = 'touchline.guest';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/**
 * A guest using Touchline with no account. The flag and everything they follow, pin and rate
 * live in this browser's localStorage.
 */
export const guestSession = {
  /** True while a guest is using the app in this browser. Sync, so services can branch on it. */
  isActive(): boolean {
    try {
      return localStorage.getItem(PREFIX) === 'active';
    } catch {
      return false;
    }
  },

  /** Continue as guest. Throws an Error with user-facing text when storage is blocked. */
  start(): void {
    try {
      localStorage.setItem(PREFIX, 'active');
    } catch {
      throw new Error(
        'This browser blocks site data, so nothing you follow could be saved. Allow site data for Touchline and try again.',
      );
    }
    notify();
  },

  /** Sign out: the flag goes, the guest's tables stay, so Continue as guest brings them back. */
  stop(): void {
    localStorage.removeItem(PREFIX);
    notify();
  },

  /** Delete my data: removes the flag and every table the guest saved in this browser. */
  erase(): void {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
    notify();
  },

  /**
   * Calls `listener` after start, stop or erase here, or when another tab changes the flag.
   * Returns a function that stops listening.
   */
  subscribe(listener: () => void): () => void {
    // A null key means another tab cleared all of localStorage.
    const onStorage = (event: StorageEvent) => {
      if (event.key === PREFIX || event.key === null) listener();
    };
    listeners.add(listener);
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
};

/** True while a guest is using the app in this browser. */
export const isGuest = () => guestSession.isActive();

/**
 * True when the user's own rows live in this app rather than in Supabase: a guest, or the mock
 * admin on mocks. Services read those rows through `localUserTable`.
 */
export const isLocalUser = () => env.useMocks || isGuest();

/** The local user's own tables: one per per-user Supabase table, and their own feeds. */
export type LocalUserTableName = 'follows' | 'pins' | 'sources' | 'creators' | 'feeds';

/** One of the local user's own tables, as returned by `localUserTable`. */
export interface LocalUserTable<Row> {
  /** The rows, or null when a guest has never saved this table. The mock admin never gets null. */
  read: () => Row[] | null;
  /** Replaces every row. Throws when the browser refuses to store them. */
  write: (rows: Row[]) => void;
}

/**
 * One of the local user's own tables: localStorage for a guest, memory (seeded from mock JSON)
 * for the mock admin. Rows are parsed with `rowSchema` on every guest read; a table that fails to
 * parse (hand-edited, an older shape) reads as null rather than crashing.
 */
export const localUserTable = <Row>(
  name: LocalUserTableName,
  rowSchema: z.ZodType<Row>,
  mockRows: NoInfer<Row>[],
): LocalUserTable<Row> => {
  const key = `${PREFIX}.${name}`;
  const rowsSchema = z.array(rowSchema);
  // Parsing copies each mock row and drops the keys the schema doesn't name, such as user_id.
  let memory = rowsSchema.parse(mockRows);

  return {
    read: () => {
      if (!guestSession.isActive()) return memory;
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return null;
        const parsed = rowsSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
    write: (rows) => {
      if (guestSession.isActive()) localStorage.setItem(key, JSON.stringify(rows));
      else memory = rows;
    },
  };
};
