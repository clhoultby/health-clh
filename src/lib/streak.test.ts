import { describe, expect, it } from 'vitest';
import {
  adherence,
  atRisk,
  attainment,
  bestStreak,
  daysSince,
  isoDate,
  missedInARow,
  recentDays,
  settledAttainment,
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

describe('missedInARow', () => {
  const today = '2026-12-28';

  it('does not count today, because today is not over', () => {
    const log = logOf('oats', ['2026-12-27']);
    expect(missedInARow(log, 'oats', today)).toBe(0);
  });

  it('counts back from yesterday', () => {
    const log = logOf('oats', ['2026-12-24']);
    // 25th, 26th and 27th were missed.
    expect(missedInARow(log, 'oats', today)).toBe(3);
  });

  it('gives up rather than looping forever on an empty log', () => {
    expect(missedInARow({}, 'oats', today)).toBe(365);
  });
});

describe('atRisk', () => {
  const today = '2026-12-28';

  it('flags the day after a miss', () => {
    expect(atRisk(logOf('oats', ['2026-12-26']), 'oats', today)).toBe(true);
  });

  it('is clear when yesterday was done', () => {
    expect(atRisk(logOf('oats', ['2026-12-27']), 'oats', today)).toBe(false);
  });

  it('is clear once today is ticked, whatever yesterday did', () => {
    expect(atRisk(logOf('oats', ['2026-12-28']), 'oats', today)).toBe(false);
  });

  it('does not warn on the day you took the pick up', () => {
    // Nothing logged, started today: there was no yesterday to miss.
    expect(atRisk({}, 'oats', today, today)).toBe(false);
  });

  it('does not count days before the pick was taken up', () => {
    // Added two days ago, done yesterday. The months before are not misses.
    const log = logOf('oats', ['2026-12-27']);
    expect(missedInARow(log, 'oats', today, '2026-12-26')).toBe(0);
    expect(atRisk(log, 'oats', today, '2026-12-26')).toBe(false);
  });

  it('still warns for a miss since the pick was taken up', () => {
    expect(atRisk({}, 'oats', today, '2026-12-20')).toBe(true);
  });
});

describe('attainment', () => {
  const today = '2026-12-28';
  const daily = { per: 'day' } as const;
  const thrice = { per: 'week', times: 3 } as const;

  it('measures a daily pick against every day', () => {
    const log = logOf('oats', recentDays(today, 7).slice(0, 5));
    expect(attainment(log, 'oats', daily, today, 14)).toBeCloseTo(5 / 14);
  });

  it('measures a weekly pick against its target, not against seven', () => {
    // Six sessions in a fortnight is exactly three a week.
    const log = logOf('squat', [
      '2026-12-28', '2026-12-26', '2026-12-24',
      '2026-12-21', '2026-12-19', '2026-12-17',
    ]);
    expect(attainment(log, 'squat', thrice, today, 14)).toBe(1);
  });

  it('caps at 1 when you overshoot', () => {
    const log = logOf('squat', recentDays(today, 14));
    expect(attainment(log, 'squat', thrice, today, 14)).toBe(1);
  });

  it('is zero for an empty log', () => {
    expect(attainment({}, 'squat', thrice, today, 14)).toBe(0);
  });
});

describe('settledAttainment', () => {
  const today = '2026-12-28';
  const daily = { per: 'day' } as const;

  it('judges day one against one day, not against a fortnight', () => {
    const { share, days } = settledAttainment({}, 'oats', daily, today, today, 14);
    expect(days).toBe(1);
    expect(share).toBe(0);

    const done = settledAttainment(logOf('oats', [today]), 'oats', daily, today, today, 14);
    expect(done.share).toBe(1);
  });

  it('widens to the full window once the time has passed', () => {
    const log = logOf('oats', recentDays(today, 20));
    const { days } = settledAttainment(log, 'oats', daily, today, '2026-11-01', 14);
    expect(days).toBe(14);
  });

  it('uses elapsed days in between', () => {
    const { days } = settledAttainment({}, 'oats', daily, today, '2026-12-24', 14);
    expect(days).toBe(5);
  });
});

describe('daysSince', () => {
  it('counts whole days forward', () => {
    expect(daysSince('2026-12-14', '2026-12-28')).toBe(14);
  });

  it('is zero on the same day and negative going back', () => {
    expect(daysSince('2026-12-28', '2026-12-28')).toBe(0);
    expect(daysSince('2026-12-28', '2026-12-27')).toBe(-1);
  });

  it('is unaffected by a daylight saving change in between', () => {
    expect(daysSince('2026-10-24', '2026-10-26')).toBe(2);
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
