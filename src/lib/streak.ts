// Pure date and adherence maths. No storage, no React -- so it can be tested.

import type { Target } from '../data/picks';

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
 * Days missed in a row, ending yesterday. Today is never a miss -- it isn't
 * over. `since` is the day the pick was taken on: the days before you signed
 * up for something are not misses, and counting them greets every new user
 * with a wall of warnings.
 */
export function missedInARow(log: Log, id: string, today: string, since?: string): number {
  let day = shiftDays(today, -1);
  let run = 0;
  while (!isDone(log, id, day) && run < 365) {
    if (since && day < since) break;
    run++;
    day = shiftDays(day, -1);
  }
  return run;
}

/** True when yesterday was missed, so today is the one that must not slip. */
export function atRisk(log: Log, id: string, today: string, since?: string): boolean {
  return !isDone(log, id, today) && missedInARow(log, id, today, since) >= 1;
}

/**
 * Share of the target met over a window, capped at 1. A three-a-week pick is
 * measured against three a week, not against seven -- otherwise every weekly
 * habit looks like a failure.
 */
export function attainment(log: Log, id: string, target: Target, today: string, days: number): number {
  const hits = recentDays(today, days).filter((d) => isDone(log, id, d)).length;
  const due = target.per === 'week' ? (target.times * days) / 7 : days;
  return Math.min(1, hits / due);
}

/**
 * Attainment measured over the shorter of the window and the time you have
 * actually had the pick. Judging day one against a fortnight reads 0%, which
 * is both untrue and the worst possible thing to show someone on day one.
 */
export function settledAttainment(
  log: Log,
  id: string,
  target: Target,
  today: string,
  since: string,
  maxWindow: number,
): { share: number; days: number } {
  const days = Math.min(maxWindow, Math.max(1, daysSince(since, today) + 1));
  return { share: attainment(log, id, target, today, days), days };
}

/** Whole days from `from` up to `to`. Negative if `to` is earlier. */
export function daysSince(from: string, to: string): number {
  const ms = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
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
