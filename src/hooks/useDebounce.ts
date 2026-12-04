import { useEffect, useState } from 'react';

/** `value` once it has stopped changing for `ms` milliseconds, so typing doesn't fetch per key. */
export const useDebounce = <T>(value: T, ms: number): T => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
};
