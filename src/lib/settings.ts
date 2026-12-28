import { useCallback, useEffect, useState } from 'react';
import { BY_ID, GOALS, PICKS, type Goal } from '../data/picks';
import { attainment, daysSince, isoDate, type Log } from './streak';

const KEY = 'health-clh.settings.v1';

/** You start with three. Eleven at once is how people quit in week two. */
export const STARTING_PICKS = 3;

/** A new pick unlocks once every active one has held up for this long. */
export const UNLOCK_WINDOW = 14;
export const UNLOCK_THRESHOLD = 0.8;

/** The three to start with: the top of the ranking for whatever you're after. */
export function suggested(goal: Goal | null): string[] {
  return (goal ? GOALS[goal].order : ['sleep', 'protein', 'steps']).slice(0, STARTING_PICKS);
}

export type Settings = {
  /**
   * Pick id to the day it joined. The single source of truth: which picks are
   * active, when each one's "never miss twice" clock starts, and when the
   * current unlock window began are all read off this.
   */
  addedAt: Record<string, string>;
  /** What you're actually trying to do. Reorders the picks by leverage. */
  goal: Goal | null;
  units: 'metric' | 'imperial';
  /** In cm. Unlocks waist-to-height ratio, which NICE prefers. */
  heightCm: number | null;
  /** Pick ids declined from the swap prompt. Never suggested again. */
  dismissed: string[];
  onboarded: boolean;
};

const BLANK: Settings = {
  addedAt: {},
  goal: null,
  units: 'metric',
  heightCm: null,
  dismissed: [],
  onboarded: false,
};

export function readSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return BLANK;
    const parsed = JSON.parse(raw) as Partial<Settings> | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.addedAt) return BLANK;

    // Drop ids that no longer exist, so retiring a pick can't wedge the app.
    const addedAt: Record<string, string> = {};
    for (const [id, day] of Object.entries(parsed.addedAt)) {
      if (BY_ID.has(id) && typeof day === 'string') addedAt[id] = day;
    }

    const goal = typeof parsed.goal === 'string' && parsed.goal in GOALS ? (parsed.goal as Goal) : null;
    return {
      addedAt,
      goal,
      units: parsed.units === 'imperial' ? 'imperial' : 'metric',
      heightCm:
        typeof parsed.heightCm === 'number' && parsed.heightCm >= 100 && parsed.heightCm <= 250
          ? parsed.heightCm
          : null,
      dismissed: Array.isArray(parsed.dismissed)
        ? parsed.dismissed.filter((id): id is string => typeof id === 'string' && BY_ID.has(id))
        : [],
      onboarded: parsed.onboarded === true && Object.keys(addedAt).length > 0,
    };
  } catch {
    return BLANK;
  }
}

export function activeIds(settings: Settings): string[] {
  return Object.keys(settings.addedAt);
}

/** Active picks, in the order they appear on the site rather than when added. */
export function activePicks(settings: Settings) {
  return PICKS.filter((p) => p.id in settings.addedAt);
}

/** The day the most recent pick joined -- when the current window started. */
export function windowFrom(settings: Settings, today: string): string {
  const days = Object.values(settings.addedAt);
  return days.length ? days.reduce((a, b) => (a > b ? a : b)) : today;
}

/** True when every active pick is at or above the threshold for the window. */
export function holding(settings: Settings, log: Log, today: string): boolean {
  return activePicks(settings).every(
    (pick) => attainment(log, pick.id, pick.target, today, UNLOCK_WINDOW) >= UNLOCK_THRESHOLD,
  );
}

/**
 * Whether a further pick has been earned: a full window since the last one was
 * added, with everything still holding. Adding a pick restarts the clock, so
 * unlocks cannot be banked by ignoring the app for a month and then having one
 * good fortnight.
 */
export function canUnlock(settings: Settings, log: Log, today: string): boolean {
  return (
    settings.onboarded &&
    activeIds(settings).length < PICKS.length &&
    daysSince(windowFrom(settings, today), today) >= UNLOCK_WINDOW &&
    holding(settings, log, today)
  );
}

/** Days left in the current window. Zero means only adherence is holding it up. */
export function daysToNextWindow(settings: Settings, today: string): number {
  return Math.max(0, UNLOCK_WINDOW - daysSince(windowFrom(settings, today), today));
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(readSettings);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* private browsing, or a full quota */
    }
  }, [settings]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setSettings(readSettings());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const start = useCallback((ids: string[], goal: Goal | null) => {
    const day = isoDate();
    setSettings((prev) => ({
      ...prev,
      addedAt: Object.fromEntries(ids.map((id) => [id, day])),
      goal,
      onboarded: true,
    }));
  }, []);

  const setGoal = useCallback((goal: Goal | null) => {
    setSettings((prev) => ({ ...prev, goal }));
  }, []);

  const setUnits = useCallback((units: Settings['units']) => {
    setSettings((prev) => ({ ...prev, units }));
  }, []);

  const setHeight = useCallback((heightCm: number | null) => {
    setSettings((prev) => ({ ...prev, heightCm }));
  }, []);

  const activate = useCallback((id: string) => {
    setSettings((prev) =>
      id in prev.addedAt ? prev : { ...prev, addedAt: { ...prev.addedAt, [id]: isoDate() } },
    );
  }, []);

  const deactivate = useCallback((id: string) => {
    setSettings((prev) => {
      const { [id]: _dropped, ...rest } = prev.addedAt;
      return { ...prev, addedAt: rest };
    });
  }, []);

  /**
   * Replace one active pick with another. The window restarts, which is
   * deliberate: swapping repeatedly should not also earn you a fourth pick.
   */
  const swap = useCallback((outId: string, inId: string) => {
    setSettings((prev) => {
      if (!(outId in prev.addedAt) || inId in prev.addedAt) return prev;
      const { [outId]: _dropped, ...rest } = prev.addedAt;
      return {
        ...prev,
        addedAt: { ...rest, [inId]: isoDate() },
        dismissed: prev.dismissed.filter((x) => x !== inId),
      };
    });
  }, []);

  const dismiss = useCallback((id: string) => {
    setSettings((prev) =>
      prev.dismissed.includes(id) ? prev : { ...prev, dismissed: [...prev.dismissed, id] },
    );
  }, []);

  const reset = useCallback(() => setSettings(BLANK), []);

  return {
    settings,
    start,
    setGoal,
    setUnits,
    setHeight,
    activate,
    deactivate,
    swap,
    dismiss,
    reset,
  };
}
