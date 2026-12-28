import { useCallback, useEffect, useState } from 'react';
import { daysSince, recentDays, shiftDays } from './streak';

const KEY = 'health-clh.body.v1';

/** Weight is always stored in kg and waist in cm; display converts. */
export type Measure = 'weight' | 'waist';
export type Entry = { weight?: number; waist?: number };
export type BodyLog = Record<string, Entry>;

/** Daily weight is mostly water. Only the smoothed line means anything. */
export const SMOOTHING = 7;

/**
 * Plausible human ranges, in stored units. Only one day can be edited -- today
 * -- so a mistyped 912 would sit in the trend permanently with no way to reach
 * back and fix it. Refusing it at the door is the cheap option.
 */
export const LIMITS: Record<Measure, { min: number; max: number }> = {
  weight: { min: 20, max: 400 },
  waist: { min: 30, max: 250 },
};

/** True when a stored value is within the plausible range for that measure. */
export function isPlausible(value: number, measure: Measure): boolean {
  const { min, max } = LIMITS[measure];
  return Number.isFinite(value) && value >= min && value <= max;
}

export function readBody(): BodyLog {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const log: BodyLog = {};
    for (const [date, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const { weight, waist } = value as Entry;
      const entry: Entry = {};
      if (typeof weight === 'number' && isPlausible(weight, 'weight')) entry.weight = weight;
      if (typeof waist === 'number' && isPlausible(waist, 'waist')) entry.waist = waist;
      if (entry.weight !== undefined || entry.waist !== undefined) log[date] = entry;
    }
    return log;
  } catch {
    return {};
  }
}

/**
 * The smoothed value on a given day: the mean of every reading in the trailing
 * window. Readings are not required daily -- people skip, and a gap should not
 * punch a hole in the line.
 */
export function trendAt(
  log: BodyLog,
  measure: Measure,
  date: string,
  window = SMOOTHING,
): number | null {
  const values = recentDays(date, window)
    .map((d) => log[d]?.[measure])
    .filter((v): v is number => typeof v === 'number');

  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Change in the smoothed value over the last `days`. Null if either end is missing. */
export function changeOver(
  log: BodyLog,
  measure: Measure,
  today: string,
  days: number,
): number | null {
  const now = trendAt(log, measure, today);
  const then = trendAt(log, measure, shiftDays(today, -days));
  return now === null || then === null ? null : now - then;
}

/** Every day in the window that has a smoothed value, oldest first. */
export function series(
  log: BodyLog,
  measure: Measure,
  today: string,
  days: number,
): { date: string; raw: number | null; trend: number }[] {
  return recentDays(today, days)
    .reverse()
    .map((date) => ({ date, raw: log[date]?.[measure] ?? null, trend: trendAt(log, measure, date) }))
    .filter((p): p is { date: string; raw: number | null; trend: number } => p.trend !== null);
}

/** The earliest day with any reading, for "since you started" figures. */
export function firstDay(log: BodyLog): string | null {
  const days = Object.keys(log).sort();
  return days[0] ?? null;
}

export function daysTracked(log: BodyLog, today: string): number {
  const first = firstDay(log);
  return first ? daysSince(first, today) + 1 : 0;
}

export function useBody() {
  const [body, setBody] = useState<BodyLog>(readBody);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(body));
    } catch {
      /* private browsing, or a full quota */
    }
  }, [body]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setBody(readBody());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** Pass null to clear a measurement for that day. */
  const record = useCallback((date: string, measure: Measure, value: number | null) => {
    if (value !== null && !isPlausible(value, measure)) return;
    setBody((prev) => {
      const entry: Entry = { ...prev[date] };
      if (value === null) delete entry[measure];
      else entry[measure] = value;

      if (entry.weight === undefined && entry.waist === undefined) {
        const { [date]: _emptied, ...rest } = prev;
        return rest;
      }
      return { ...prev, [date]: entry };
    });
  }, []);

  const clearBody = useCallback(() => setBody({}), []);

  return { body, record, clearBody };
}

// ---- units ----------------------------------------------------------------

export type Units = 'metric' | 'imperial';

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export const UNIT_LABEL: Record<Units, Record<Measure, string>> = {
  metric: { weight: 'kg', waist: 'cm' },
  imperial: { weight: 'lb', waist: 'in' },
};

/** Stored value to what the user sees. */
export function toDisplay(value: number, measure: Measure, units: Units): number {
  if (units === 'metric') return value;
  return measure === 'weight' ? value / KG_PER_LB : value / CM_PER_IN;
}

/** What the user typed to what gets stored. */
export function toStored(value: number, measure: Measure, units: Units): number {
  if (units === 'metric') return value;
  return measure === 'weight' ? value * KG_PER_LB : value * CM_PER_IN;
}
