import { describe, expect, it } from 'vitest';
import {
  adherence,
  bestStreak,
  currentStreak,
  isoDate,
  recentDays,
  shiftDays,
  weekCount,
  type Log,
} from './streak';

/** Builds a log where `id` was done on each of the given dates. */
function logOf(id: string, dates: string[]): Log {
  return Object.fromEntries(dates.map((d) => [d, [id]]));
}

describe('shiftDays', () => {
  it('crosses month and year boundaries', () => {
    expect(shiftDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('handles leap days', () => {
    expect(shiftDays('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('does not drift across a daylight saving change', () => {
    // UK clocks go forward on 2026-03-29 and back on 2026-10-25.
    expect(shiftDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(shiftDays('2026-10-26', -2)).toBe('2026-10-24');
  });
});

describe('isoDate', () => {
  it('zero-pads month and day', () => {
    expect(isoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('recentDays', () => {
  it('counts back from today, today first', () => {
    expect(recentDays('2026-12-28', 3)).toEqual(['2026-12-28', '2026-12-27', '2026-12-26']);
  });
});

describe('currentStreak', () => {
  const today = '2026-12-28';

  it('counts a run that includes today', () => {
    const log = logOf('oats', ['2026-12-26', '2026-12-27', '2026-12-28']);
    expect(currentStreak(log, 'oats', today)).toBe(3);
  });

  it('keeps the streak alive before today is ticked', () => {
    const log = logOf('oats', ['2026-12-26', '2026-12-27']);
    expect(currentStreak(log, 'oats', today)).toBe(2);
  });

  it('breaks once yesterday is missed too', () => {
    const log = logOf('oats', ['2026-12-25', '2026-12-26']);
    expect(currentStreak(log, 'oats', today)).toBe(0);
  });

  it('ignores other picks on the same day', () => {
    const log: Log = { '2026-12-28': ['creatine'], '2026-12-27': ['oats'] };
    expect(currentStreak(log, 'oats', today)).toBe(1);
    expect(currentStreak(log, 'creatine', today)).toBe(1);
  });

  it('is zero for an empty log', () => {
    expect(currentStreak({}, 'oats', today)).toBe(0);
  });
});

describe('bestStreak', () => {
  it('finds the longest run, not the latest', () => {
    const log = logOf('oats', [
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-20',
      '2026-12-21',
    ]);
    expect(bestStreak(log, 'oats')).toBe(4);
  });

  it('is zero when the pick was never done', () => {
    expect(bestStreak(logOf('oats', ['2026-12-01']), 'creatine')).toBe(0);
  });
});

describe('weekCount', () => {
  it('counts only the last seven days', () => {
    const log = logOf('squat', ['2026-12-28', '2026-12-24', '2026-12-22', '2026-12-20']);
    // 2026-12-20 is eight days back, so it falls outside the window.
    expect(weekCount(log, 'squat', '2026-12-28')).toBe(3);
  });
});

describe('adherence', () => {
  it('is the share of the window completed', () => {
    const log = logOf('oats', ['2026-12-28', '2026-12-27']);
    expect(adherence(log, 'oats', '2026-12-28', 4)).toBe(0.5);
  });
});
