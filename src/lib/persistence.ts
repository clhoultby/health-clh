import { useCallback, useEffect, useState } from 'react';

// Browsers may evict site storage under pressure, and Safari deletes
// script-writable storage after seven days without interaction. Persistence
// asks to be exempt from the automatic kind. It covers the whole origin, so
// it protects localStorage as it stands -- no migration needed.

export type StorageState = {
  /** Whether the Storage API is available at all (needs a secure context). */
  supported: boolean;
  /** Whether the browser has marked this origin as persistent. */
  persisted: boolean;
  usage: number | null;
  quota: number | null;
};

const BLANK: StorageState = { supported: false, persisted: false, usage: null, quota: null };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

/**
 * What this site is actually storing, in bytes.
 *
 * Measured directly rather than taken from estimate(), which does not count
 * localStorage in every browser -- Chrome reports 0 for an origin using only
 * localStorage, and showing someone "0 B" next to a year of readings is worse
 * than showing nothing.
 */
export function ownUsage(keys: string[]): number {
  if (typeof localStorage === 'undefined') return 0;
  let bytes = 0;
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value !== null) bytes += new Blob([key, value]).size;
  }
  return bytes;
}

function available(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'storage' in navigator &&
    typeof navigator.storage?.persist === 'function'
  );
}

async function read(): Promise<StorageState> {
  if (!available()) return BLANK;
  try {
    const persisted = await navigator.storage.persisted();
    // estimate() is a separate capability and may be missing where persist()
    // is not, so a failure here must not hide the persistence state.
    let usage: number | null = null;
    let quota: number | null = null;
    if (typeof navigator.storage.estimate === 'function') {
      const e = await navigator.storage.estimate();
      usage = e.usage ?? null;
      quota = e.quota ?? null;
    }
    return { supported: true, persisted, usage, quota };
  } catch {
    return BLANK;
  }
}

export function usePersistence() {
  const [state, setState] = useState<StorageState>(BLANK);
  /** Null until asked; false means the browser said no this time. */
  const [granted, setGranted] = useState<boolean | null>(null);

  const refresh = useCallback(() => {
    read().then(setState);
  }, []);

  useEffect(refresh, [refresh]);

  /**
   * Browsers decide this themselves, mostly on how installed or engaged-with
   * the site is, and a refusal is silent rather than an error -- so the result
   * has to be reported honestly rather than assumed.
   */
  const request = useCallback(async () => {
    if (!available()) return false;
    try {
      const ok = await navigator.storage.persist();
      setGranted(ok);
      refresh();
      return ok;
    } catch {
      setGranted(false);
      return false;
    }
  }, [refresh]);

  return { ...state, granted, request, refresh };
}
