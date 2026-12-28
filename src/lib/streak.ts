// Pure date and streak maths. No storage, no React -- so it can be tested.

/** What a day's entry looks like: the ids of the picks ticked off that day. */
export type Log = Record<string, string[]>;

const pad = (n: number) => String(n).padStart(2, '0');

/** The user's local calendar date as YYYY-MM-DD. The log is keyed by this. */
export function isoDate(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Day arithmetic runs in UTC, so a clock change can't skip or repeat a day. */
export function shiftDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const out = new Date(Date.UTC(y, m - 1, d) + days * 86_400_000);
  return `${out.getUTCFullYear()}-${pad(out.getUTCMonth() + 1)}-${pad(out.getUTCDate())}`;
}

/** Dates counting back from `today`, today first. */
export function recentDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftDays(today, -i));
}

export function isDone(log: Log, id: string, date: string): boolean {
  return log[date]?.includes(id) ?? false;
}

/**
 * Consecutive completed days ending today or yesterday. An unticked today does
 * not break the streak: the day isn't over yet, and a streak that reads zero
 * every morning is useless.
 */
export function currentStreak(log: Log, id: string, today: string): number {
  let day = isDone(log, id, today) ? today : shiftDays(today, -1);
  let run = 0;
  while (isDone(log, id, day)) {
    run++;
    day = shiftDays(day, -1);
  }
  return run;
}

/** The longest run of consecutive completed days anywhere in the log. */
export function bestStreak(log: Log, id: string): number {
  const days = Object.keys(log)
    .filter((d) => log[d].includes(id))
    .sort();

  let best = 0;
  let run = 0;
  let previous = '';
  for (const day of days) {
    run = previous && shiftDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

/** How many of the last seven days, today included, were completed. */
export function weekCount(log: Log, id: string, today: string): number {
  return recentDays(today, 7).filter((d) => isDone(log, id, d)).length;
}

/** Share of the last `days` days completed, from 0 to 1. */
export function adherence(log: Log, id: string, today: string, days: number): number {
  return recentDays(today, days).filter((d) => isDone(log, id, d)).length / days;
}
