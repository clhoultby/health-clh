import { useCallback, useEffect, useState } from 'react';
import { isoDate, type Log } from './streak';

// Everything stays on the device. There is no account and no server to sync
// with, which is also why the data can vanish -- see the note in About.
const KEY = 'health-clh.log.v1';

export function readLog(): Log {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    // Rebuild rather than trust it: this value survives app versions and can
    // have been hand-edited or half-written.
    const log: Log = {};
    for (const [date, ids] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(ids)) {
        log[date] = ids.filter((id): id is string => typeof id === 'string');
      }
    }
    return log;
  } catch {
    return {};
  }
}

export function useLog() {
  const [log, setLog] = useState<Log>(readLog);

  useEffect(() => {
    // Private browsing and a full quota both throw. The tick should still
    // register for this session rather than take the page down.
    try {
      localStorage.setItem(KEY, JSON.stringify(log));
    } catch {
      /* not much to do about it */
    }
  }, [log]);

  // Keep a second tab in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setLog(readLog());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggle = useCallback((id: string, date: string = isoDate()) => {
    setLog((prev) => {
      const done = prev[date] ?? [];
      const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
      if (next.length === 0) {
        const { [date]: _emptied, ...rest } = prev;
        return rest;
      }
      return { ...prev, [date]: next };
    });
  }, []);

  const clear = useCallback(() => setLog({}), []);

  return { log, toggle, clear };
}
