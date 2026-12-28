import { describe, expect, it } from 'vitest';
import { canUnlock, daysToNextWindow, holding, readSettings, windowFrom, type Settings } from './settings';
import { recentDays, type Log } from './streak';

const TODAY = '2026-12-28';

function settings(added = '2026-12-01', over: Partial<Settings> = {}): Settings {
  const addedAt = Object.fromEntries(['sleep', 'protein', 'squat'].map((id) => [id, added]));
  return {
    addedAt,
    goal: null,
    units: 'metric',
    heightCm: null,
    dismissed: [],
    onboarded: true,
    ...over,
  };
}

/** Marks every given pick as done on each of the given dates. */
function logOf(ids: string[], dates: string[]): Log {
  return Object.fromEntries(dates.map((d) => [d, ids]));
}

const PERFECT = logOf(['sleep', 'protein', 'squat'], recentDays(TODAY, 14));

describe('holding', () => {
  it('passes when every active pick clears the threshold', () => {
    expect(holding(settings(), PERFECT, TODAY)).toBe(true);
  });

  it('fails when one pick drags, even if the others are perfect', () => {
    const log = logOf(['sleep', 'protein'], recentDays(TODAY, 14));
    expect(holding(settings(), log, TODAY)).toBe(false);
  });

  it('judges a weekly pick against its weekly target', () => {
    // Squat three times a week only, but that is the whole target.
    const log: Log = { ...logOf(['sleep', 'protein'], recentDays(TODAY, 14)) };
    for (const d of ['2026-12-28', '2026-12-26', '2026-12-24', '2026-12-21', '2026-12-19', '2026-12-17']) {
      log[d] = [...(log[d] ?? []), 'squat'];
    }
    expect(holding(settings(), log, TODAY)).toBe(true);
  });
});

describe('canUnlock', () => {
  it('opens after a full window held', () => {
    expect(canUnlock(settings(), PERFECT, TODAY)).toBe(true);
  });

  it('stays shut inside the window, however good the adherence', () => {
    expect(canUnlock(settings('2026-12-20'), PERFECT, TODAY)).toBe(false);
  });

  it('stays shut while a pick is below threshold', () => {
    const log = logOf(['sleep', 'protein'], recentDays(TODAY, 14));
    expect(canUnlock(settings(), log, TODAY)).toBe(false);
  });

  it('cannot be banked by a long absence and one good fortnight', () => {
    // Started in June, nothing logged until the last two weeks. Still only
    // one pick is on offer -- adding it restarts the clock.
    const stale = settings('2026-06-01');
    expect(canUnlock(stale, PERFECT, TODAY)).toBe(true);

    // Taking the unlock moves the window to today, so the next one is a full
    // fortnight away rather than immediately available too.
    const afterAdding: Settings = { ...stale, addedAt: { ...stale.addedAt, oats: TODAY } };
    expect(windowFrom(afterAdding, TODAY)).toBe(TODAY);
    expect(daysToNextWindow(afterAdding, TODAY)).toBe(14);
    expect(canUnlock(afterAdding, PERFECT, TODAY)).toBe(false);
  });

  it('stays shut before onboarding', () => {
    expect(canUnlock(settings('2026-12-01', { onboarded: false }), PERFECT, TODAY)).toBe(false);
  });
});

describe('readSettings', () => {
  it('falls back to blank when nothing is stored', () => {
    expect(readSettings().onboarded).toBe(false);
  });
});
