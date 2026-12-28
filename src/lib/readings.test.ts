import { describe, expect, it } from 'vitest';
import { MARKER_BY_ID } from '../data/markers';
import {
  changeOver,
  daysTracked,
  firstDay,
  isPlausible,
  latest,
  readReadings,
  series,
  staleness,
  toDisplay,
  toStored,
  trendAt,
  unitLabel,
  type Readings,
} from './readings';

const TODAY = '2026-12-28';
const weight = MARKER_BY_ID.get('weight')!;
const waist = MARKER_BY_ID.get('waist')!;
const bp = MARKER_BY_ID.get('bp')!;

/** A log with one weight reading per listed day. */
function weights(pairs: [string, number][]): Readings {
  return Object.fromEntries(pairs.map(([d, w]) => [d, { weight: w }]));
}

describe('trendAt', () => {
  it('averages the trailing window', () => {
    const log = weights([[TODAY, 100], ['2026-12-27', 102], ['2026-12-26', 101]]);
    expect(trendAt(log, 'weight', TODAY)).toBeCloseTo(101);
  });

  it('ignores readings outside the window', () => {
    expect(trendAt(weights([[TODAY, 100], ['2026-12-01', 120]]), 'weight', TODAY)).toBe(100);
  });

  it('survives gaps rather than returning nothing', () => {
    expect(trendAt(weights([['2026-12-24', 98]]), 'weight', TODAY)).toBe(98);
  });

  it('is null when the window is empty', () => {
    expect(trendAt({}, 'weight', TODAY)).toBe(null);
    expect(trendAt(weights([['2026-11-01', 90]]), 'weight', TODAY)).toBe(null);
  });

  it('keeps markers separate', () => {
    const log: Readings = { [TODAY]: { weight: 100, waist: 95, bp: 128 } };
    expect(trendAt(log, 'weight', TODAY)).toBe(100);
    expect(trendAt(log, 'waist', TODAY)).toBe(95);
    expect(trendAt(log, 'bp', TODAY)).toBe(128);
  });
});

describe('latest and staleness', () => {
  it('finds the most recent reading however old', () => {
    const log = weights([['2026-06-01', 110], ['2026-11-20', 104]]);
    expect(latest(log, 'weight')).toEqual({ date: '2026-11-20', value: 104 });
    expect(staleness(log, 'weight', TODAY)).toBe(38);
  });

  it('is null for a marker never recorded', () => {
    expect(latest(weights([[TODAY, 100]]), 'bp')).toBe(null);
    expect(staleness({}, 'bp', TODAY)).toBe(null);
  });

  it('reports zero staleness for a reading taken today', () => {
    expect(staleness(weights([[TODAY, 100]]), 'weight', TODAY)).toBe(0);
  });
});

describe('changeOver', () => {
  it('compares smoothed values, not raw ones', () => {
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
  it('starts at the first reading and runs to today', () => {
    const log = weights([['2026-12-27', 100], [TODAY, 98]]);
    expect(series(log, 'weight', TODAY, 30).map((p) => p.date)).toEqual(['2026-12-27', TODAY]);
  });

  it('keeps the raw reading alongside the trend', () => {
    const last = series(weights([[TODAY, 98]]), 'weight', TODAY, 30).at(-1);
    expect(last).toEqual({ date: TODAY, raw: 98, trend: 98 });
  });

  it('is empty for an empty log', () => {
    expect(series({}, 'weight', TODAY, 30)).toEqual([]);
  });
});

describe('firstDay and daysTracked', () => {
  it('can scope to one marker', () => {
    const log: Readings = { '2026-12-01': { weight: 100 }, '2026-12-20': { bp: 128 } };
    expect(firstDay(log)).toBe('2026-12-01');
    expect(firstDay(log, 'bp')).toBe('2026-12-20');
    expect(daysTracked(log, TODAY, 'bp')).toBe(9);
  });

  it('is empty-safe', () => {
    expect(firstDay({})).toBe(null);
    expect(daysTracked({}, TODAY)).toBe(0);
  });
});

describe('isPlausible', () => {
  it('accepts ordinary human measurements', () => {
    expect(isPlausible(93.4, 'weight')).toBe(true);
    expect(isPlausible(101, 'waist')).toBe(true);
    expect(isPlausible(128, 'bp')).toBe(true);
    expect(isPlausible(58, 'rhr')).toBe(true);
    expect(isPlausible(44.2, 'vo2max')).toBe(true);
    expect(isPlausible(110, 'squat5rm')).toBe(true);
  });

  it('rejects a mistyped decimal point', () => {
    expect(isPlausible(912, 'weight')).toBe(false);
    expect(isPlausible(1010, 'waist')).toBe(false);
    expect(isPlausible(1280, 'bp')).toBe(false);
  });

  it('rejects zero, negatives and nonsense', () => {
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isPlausible(bad, 'weight'), String(bad)).toBe(false);
    }
  });

  it('has a limit for every marker, so none falls through to the loose default', () => {
    for (const id of MARKER_BY_ID.keys()) {
      expect(isPlausible(-1, id), id).toBe(false);
    }
  });
});

describe('units', () => {
  it('only converts mass and length', () => {
    expect(unitLabel(weight, 'imperial')).toBe('lb');
    expect(unitLabel(waist, 'imperial')).toBe('in');
    // mmHg is mmHg on both sides of the Atlantic.
    expect(unitLabel(bp, 'imperial')).toBe('mmHg');
    expect(toDisplay(128, bp, 'imperial')).toBe(128);
    expect(toStored(128, bp, 'imperial')).toBe(128);
  });

  it('round-trips imperial without drift', () => {
    for (const marker of [weight, waist]) {
      const shown = toDisplay(96, marker, 'imperial');
      expect(toStored(shown, marker, 'imperial')).toBeCloseTo(96, 10);
    }
  });

  it('converts in the right direction', () => {
    expect(toDisplay(100, weight, 'imperial')).toBeCloseTo(220.46, 1);
    expect(toDisplay(100, waist, 'imperial')).toBeCloseTo(39.37, 1);
  });

  it('leaves metric alone', () => {
    expect(toDisplay(82.5, weight, 'metric')).toBe(82.5);
  });
});

describe('readReadings', () => {
  it('returns empty without storage', () => {
    expect(readReadings()).toEqual({});
  });
});
