import { describe, expect, it } from 'vitest';
import { assess, settled } from './assess';
import { MARKERS } from '../data/markers';
import type { Readings } from './readings';

const TODAY = '2026-12-28';
const HEIGHT = 180;

/** A log with one reading per marker, taken today. */
function all(values: Record<string, number>, date = TODAY): Readings {
  return { [date]: values };
}

/** Readings that put every marker in a good band, so nothing else flags. */
const HEALTHY: Record<string, number> = {
  bp: 115,
  waist: 85,
  rhr: 58,
  vo2max: 52,
  squat5rm: 120,
  weight: 78,
};

describe('assess', () => {
  it('flags every marker as never measured on an empty log', () => {
    const flags = assess({}, TODAY, HEIGHT);
    expect(flags).toHaveLength(MARKERS.length);
    expect(flags.every((f) => f.kind === 'never-measured')).toBe(true);
  });

  it('says nothing when everything is in range and fresh', () => {
    expect(assess(all(HEALTHY), TODAY, HEIGHT)).toEqual([]);
  });

  it('flags a value outside its band', () => {
    const flags = assess(all({ ...HEALTHY, bp: 142 }), TODAY, HEIGHT);
    expect(flags).toHaveLength(1);
    expect(flags[0].marker.id).toBe('bp');
    expect(flags[0].kind).toBe('out-of-range');
    expect(flags[0].detail).toContain('Stage 1');
  });

  it('puts the worse tone first', () => {
    // 155 is Stage 2 (alert); a 95 cm waist on a 180 cm frame is watch.
    const flags = assess(all({ ...HEALTHY, bp: 155, waist: 95 }), TODAY, HEIGHT);
    expect(flags.map((f) => f.marker.id)).toEqual(['bp', 'waist']);
    expect(flags[0].tone).toBe('alert');
  });

  it('ranks out-of-range above never-measured above overdue', () => {
    const readings: Readings = {
      [TODAY]: { bp: 142 },
      // vo2max measured, but far too long ago (cadence 90, factor 2).
      '2026-01-01': { vo2max: 52 },
    };
    const kinds = assess(readings, TODAY, HEIGHT).map((f) => f.kind);
    expect(kinds[0]).toBe('out-of-range');
    expect(kinds.lastIndexOf('overdue')).toBe(kinds.length - 1);
  });

  it('only calls a reading overdue past twice its cadence', () => {
    // Weight's cadence is 1 day, so 2 days is fine and 3 is not.
    const fresh = assess(all(HEALTHY, '2026-12-26'), TODAY, HEIGHT);
    expect(fresh.find((f) => f.marker.id === 'weight')).toBeUndefined();

    const stale = assess(all(HEALTHY, '2026-12-24'), TODAY, HEIGHT);
    expect(stale.find((f) => f.marker.id === 'weight')?.kind).toBe('overdue');
  });

  it('never flags an unbanded marker as out of range', () => {
    const flags = assess(all({ ...HEALTHY, squat5rm: 40 }), TODAY, HEIGHT);
    expect(flags.find((f) => f.marker.id === 'squat5rm')).toBeUndefined();
  });
});

describe('height changes the waist verdict', () => {
  // 95 cm is under the absolute 102 cm threshold, so it reads "Increased
  // risk" either way -- but the ratio is what NICE prefers, and it is the
  // reason a tall and a short man get different answers from one number.
  it('passes a 95 cm waist on a tall frame and fails it on a short one', () => {
    const readings = all({ ...HEALTHY, waist: 95 });
    expect(assess(readings, TODAY, 200).find((f) => f.marker.id === 'waist')).toBeUndefined();
    expect(assess(readings, TODAY, 170).find((f) => f.marker.id === 'waist')?.detail).toContain(
      'central adiposity',
    );
  });

  it('falls back to the absolute thresholds without a height', () => {
    const readings = all({ ...HEALTHY, waist: 97 });
    expect(assess(readings, TODAY, null).find((f) => f.marker.id === 'waist')?.detail).toBe(
      'Increased risk',
    );
  });
});

describe('settled', () => {
  it('lists markers sitting in a good band', () => {
    expect(settled(all(HEALTHY), HEIGHT).map((m) => m.id)).toContain('bp');
  });

  it('excludes unmeasured and unbanded markers', () => {
    const ids = settled(all(HEALTHY), HEIGHT).map((m) => m.id);
    expect(ids).not.toContain('squat5rm');
    expect(settled({}, HEIGHT)).toEqual([]);
  });
});
