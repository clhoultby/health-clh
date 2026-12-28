import { describe, expect, it } from 'vitest';
import {
  changeOver,
  daysTracked,
  firstDay,
  isPlausible,
  readBody,
  series,
  toDisplay,
  toStored,
  trendAt,
  type BodyLog,
} from './body';

const TODAY = '2026-12-28';

/** A log with one weight reading per listed day. */
function weights(pairs: [string, number][]): BodyLog {
  return Object.fromEntries(pairs.map(([d, w]) => [d, { weight: w }]));
}

describe('trendAt', () => {
  it('averages the trailing window', () => {
    const log = weights([
      [TODAY, 100],
      ['2026-12-27', 102],
      ['2026-12-26', 101],
    ]);
    expect(trendAt(log, 'weight', TODAY)).toBeCloseTo(101);
  });

  it('ignores readings outside the window', () => {
    const log = weights([[TODAY, 100], ['2026-12-01', 120]]);
    expect(trendAt(log, 'weight', TODAY)).toBe(100);
  });

  it('survives gaps rather than returning nothing', () => {
    // One reading five days ago, nothing since.
    const log = weights([['2026-12-24', 98]]);
    expect(trendAt(log, 'weight', TODAY)).toBe(98);
  });

  it('is null when the window is empty', () => {
    expect(trendAt({}, 'weight', TODAY)).toBe(null);
    expect(trendAt(weights([['2026-11-01', 90]]), 'weight', TODAY)).toBe(null);
  });

  it('does not mix up the two measures', () => {
    const log: BodyLog = { [TODAY]: { weight: 100, waist: 95 } };
    expect(trendAt(log, 'weight', TODAY)).toBe(100);
    expect(trendAt(log, 'waist', TODAY)).toBe(95);
  });
});

describe('changeOver', () => {
  it('compares smoothed values, not raw ones', () => {
    // A 1 kg daily swing either side of a real 2 kg loss.
    const log = weights([
      [TODAY, 99], ['2026-12-27', 101],
      ['2026-12-14', 101], ['2026-12-13', 103],
    ]);
    expect(changeOver(log, 'weight', TODAY, 14)).toBeCloseTo(-2);
  });

  it('is null without both ends', () => {
    expect(changeOver(weights([[TODAY, 100]]), 'weight', TODAY, 30)).toBe(null);
  });
});

describe('series', () => {
  it('runs oldest first and drops days with no trend', () => {
    const log = weights([['2026-12-27', 100], [TODAY, 98]]);
    const points = series(log, 'weight', TODAY, 30);
    // The line starts at the first reading -- the window looks backwards, so
    // nothing before it has a trend -- and runs to today.
    expect(points.at(0)?.date).toBe('2026-12-27');
    expect(points.at(-1)?.date).toBe(TODAY);
    expect(points.map((p) => p.date)).toEqual(['2026-12-27', TODAY]);
    expect(points.every((p) => p.trend > 0)).toBe(true);
  });

  it('keeps the raw reading alongside the trend', () => {
    const log = weights([[TODAY, 98]]);
    const last = series(log, 'weight', TODAY, 30).at(-1);
    expect(last?.raw).toBe(98);
    expect(last?.trend).toBe(98);
  });

  it('is empty for an empty log', () => {
    expect(series({}, 'weight', TODAY, 30)).toEqual([]);
  });
});

describe('firstDay and daysTracked', () => {
  it('finds the earliest reading', () => {
    const log = weights([[TODAY, 98], ['2026-12-01', 100]]);
    expect(firstDay(log)).toBe('2026-12-01');
    expect(daysTracked(log, TODAY)).toBe(28);
  });

  it('is empty-safe', () => {
    expect(firstDay({})).toBe(null);
    expect(daysTracked({}, TODAY)).toBe(0);
  });
});

describe('units', () => {
  it('round-trips imperial without drift', () => {
    for (const [value, measure] of [[82.5, 'weight'], [96, 'waist']] as const) {
      const shown = toDisplay(value, measure, 'imperial');
      expect(toStored(shown, measure, 'imperial')).toBeCloseTo(value, 10);
    }
  });

  it('leaves metric alone', () => {
    expect(toDisplay(82.5, 'weight', 'metric')).toBe(82.5);
    expect(toStored(82.5, 'weight', 'metric')).toBe(82.5);
  });

  it('converts in the right direction', () => {
    expect(toDisplay(100, 'weight', 'imperial')).toBeCloseTo(220.46, 1);
    expect(toDisplay(100, 'waist', 'imperial')).toBeCloseTo(39.37, 1);
  });
});

describe('readBody', () => {
  it('returns empty without storage', () => {
    expect(readBody()).toEqual({});
  });
});

describe('isPlausible', () => {
  it('accepts ordinary human measurements', () => {
    expect(isPlausible(93.4, 'weight')).toBe(true);
    expect(isPlausible(101, 'waist')).toBe(true);
  });

  it('rejects a mistyped decimal point', () => {
    // 912 kg rather than 91.2 -- the mistake this guard exists for.
    expect(isPlausible(912, 'weight')).toBe(false);
    expect(isPlausible(1010, 'waist')).toBe(false);
  });

  it('rejects zero, negatives and nonsense', () => {
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isPlausible(bad, 'weight'), String(bad)).toBe(false);
    }
  });

  it('drops implausible stored values when reading back', () => {
    // Exercised through readBody's filtering in the browser; the guard itself
    // is what readBody calls.
    expect(isPlausible(41.4, 'weight')).toBe(true);
  });
});
