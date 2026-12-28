import { useCallback, useEffect, useState } from 'react';
import { MARKER_BY_ID, nextBand, type Marker } from '../data/markers';
import { daysSince, recentDays, shiftDays } from './streak';

// Carried over from the weight/waist-only version, which stored exactly this
// shape -- so existing readings load untouched.
const KEY = 'health-clh.body.v1';

/** Marker id to value, in that marker's own stored unit. */
export type Entry = Record<string, number>;
export type Readings = Record<string, Entry>;

/** A single day's number is noise for most markers. Only the line means anything. */
export const SMOOTHING = 7;

/**
 * Plausible human ranges, in stored units. Only today can be edited, so a
 * mistyped 912 would sit in the trend permanently with no way to reach back
 * and fix it. Refusing it at the door is the cheap option.
 */
export const LIMITS: Record<string, { min: number; max: number }> = {
  weight: { min: 20, max: 400 },
  waist: { min: 30, max: 250 },
  bp: { min: 60, max: 260 },
  rhr: { min: 25, max: 220 },
  vo2max: { min: 10, max: 100 },
  squat5rm: { min: 20, max: 400 },
};

export function isPlausible(value: number, markerId: string): boolean {
  const limit = LIMITS[markerId];
  if (!limit) return Number.isFinite(value) && value > 0;
  return Number.isFinite(value) && value >= limit.min && value <= limit.max;
}

export function readReadings(): Readings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const log: Readings = {};
    for (const [date, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const entry: Entry = {};
      for (const [id, n] of Object.entries(value as Record<string, unknown>)) {
        // Unknown ids are dropped, so retiring a marker can't wedge the app.
        if (MARKER_BY_ID.has(id) && typeof n === 'number' && isPlausible(n, id)) entry[id] = n;
      }
      if (Object.keys(entry).length > 0) log[date] = entry;
    }
    return log;
  } catch {
    return {};
  }
}

/**
 * The smoothed value on a given day: the mean of every reading in the trailing
 * window. Readings are not required daily -- most markers are not daily -- and
 * a gap should not punch a hole in the line.
 */
export function trendAt(
  log: Readings,
  markerId: string,
  date: string,
  window = SMOOTHING,
): number | null {
  const values = recentDays(date, window)
    .map((d) => log[d]?.[markerId])
    .filter((v): v is number => typeof v === 'number');

  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** The most recent reading at all, however old, with the day it was taken. */
export function latest(log: Readings, markerId: string): { date: string; value: number } | null {
  const days = Object.keys(log)
    .filter((d) => typeof log[d][markerId] === 'number')
    .sort();
  const date = days.at(-1);
  return date ? { date, value: log[date][markerId] } : null;
}

/** Days since the last reading. Null if there has never been one. */
export function staleness(log: Readings, markerId: string, today: string): number | null {
  const last = latest(log, markerId);
  return last ? daysSince(last.date, today) : null;
}

/** Change in the smoothed value over the last `days`. Null if either end is missing. */
export function changeOver(
  log: Readings,
  markerId: string,
  today: string,
  days: number,
): number | null {
  const now = trendAt(log, markerId, today);
  const then = trendAt(log, markerId, shiftDays(today, -days));
  return now === null || then === null ? null : now - then;
}

/** One day on the chart: the reading taken that day, if any, and the line. */
export type Point = { date: string; raw: number | null; trend: number };

/** Every day in the window that has a smoothed value, oldest first. */
export function series(log: Readings, markerId: string, today: string, days: number): Point[] {
  return recentDays(today, days)
    .reverse()
    .map((date): { date: string; raw: number | null; trend: number | null } => ({
      date,
      raw: log[date]?.[markerId] ?? null,
      trend: trendAt(log, markerId, date),
    }))
    .filter((p): p is Point => p.trend !== null);
}

export function firstDay(log: Readings, markerId?: string): string | null {
  const days = Object.keys(log)
    .filter((d) => markerId === undefined || typeof log[d][markerId] === 'number')
    .sort();
  return days[0] ?? null;
}

export function daysTracked(log: Readings, today: string, markerId?: string): number {
  const first = firstDay(log, markerId);
  return first ? daysSince(first, today) + 1 : 0;
}

export function useReadings() {
  const [readings, setReadings] = useState<Readings>(readReadings);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(readings));
    } catch {
      /* private browsing, or a full quota */
    }
  }, [readings]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setReadings(readReadings());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** Pass null to clear a reading for that day. */
  const record = useCallback((date: string, markerId: string, value: number | null) => {
    if (value !== null && !isPlausible(value, markerId)) return;
    setReadings((prev) => {
      const entry: Entry = { ...prev[date] };
      if (value === null) delete entry[markerId];
      else entry[markerId] = value;

      if (Object.keys(entry).length === 0) {
        const { [date]: _emptied, ...rest } = prev;
        return rest;
      }
      return { ...prev, [date]: entry };
    });
  }, []);

  const clearReadings = useCallback(() => setReadings({}), []);

  return { readings, record, clearReadings };
}

// ---- units ----------------------------------------------------------------

export type Units = 'metric' | 'imperial';

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

/** Most markers are unit-invariant: mmHg, bpm and ml/kg/min don't convert. */
export function unitLabel(marker: Marker, units: Units): string {
  if (units === 'metric' || !marker.convert) return marker.unit;
  return marker.convert === 'mass' ? 'lb' : 'in';
}

export function toDisplay(value: number, marker: Marker, units: Units): number {
  if (units === 'metric' || !marker.convert) return value;
  return marker.convert === 'mass' ? value / KG_PER_LB : value / CM_PER_IN;
}

export function toStored(value: number, marker: Marker, units: Units): number {
  if (units === 'metric' || !marker.convert) return value;
  return marker.convert === 'mass' ? value * KG_PER_LB : value * CM_PER_IN;
}

/**
 * "2.5 cm to Increased central adiposity", or null in the best band.
 *
 * Both conversions are plain multiplications, so a difference converts the
 * same way a value does -- no offset to worry about.
 */
export function nextBandLabel(
  marker: Marker,
  value: number,
  heightCm: number | null,
  units: Units,
): string | null {
  const next = nextBand(marker, value, heightCm);
  if (!next) return null;
  const distance = toDisplay(next.distance, marker, units).toFixed(marker.decimals);
  return `${distance} ${unitLabel(marker, units)} to ${next.band.label}`;
}
