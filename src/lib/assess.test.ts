import { describe, expect, it } from 'vitest';
import { assess, hasVerdict, rankByRead, settled, spareSlots, uncoveredLever } from './assess';
import { MARKERS } from '../data/markers';
import { GOALS } from '../data/picks';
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

describe('rankByRead', () => {
  // Taken from the real data rather than hardcoded, so adding a pick cannot
  // silently drift this fixture out of step with the app.
  const GOAL = GOALS.fatloss.order;

  it('falls back to the goal order when nothing is out of range', () => {
    expect(rankByRead(assess(all(HEALTHY), TODAY, HEIGHT), GOAL)).toEqual(GOAL);
  });

  it('returns a full ordering with no duplicates', () => {
    const flags = assess(all({ ...HEALTHY, bp: 155 }), TODAY, HEIGHT);
    const ranked = rankByRead(flags, GOAL);
    expect(new Set(ranked).size).toBe(ranked.length);
    expect(new Set(ranked)).toEqual(new Set(GOAL));
  });

  it('promotes the top lever of an out-of-range marker', () => {
    // Blood pressure's first lever is crucifers, which sits 7th by goal.
    const flags = assess(all({ ...HEALTHY, bp: 155 }), TODAY, HEIGHT);
    expect(rankByRead(flags, GOAL)[0]).toBe('crucifers');
  });

  it('raises a marker\'s own lever when that marker is the more severe one', () => {
    // Crucifers is a lever for blood pressure and nothing else, so its
    // standing tracks blood pressure's severity alone.
    const bpWorse = rankByRead(
      assess(all({ ...HEALTHY, bp: 155, vo2max: 36 }), TODAY, HEIGHT), // alert / watch
      GOAL,
    );
    const vo2Worse = rankByRead(
      assess(all({ ...HEALTHY, bp: 142, vo2max: 30 }), TODAY, HEIGHT), // watch / alert
      GOAL,
    );
    expect(bpWorse.indexOf('crucifers')).toBeLessThan(vo2Worse.indexOf('crucifers'));
  });

  it('lets breadth beat severity, which is the intended trade', () => {
    // Zone 2 is a lever for both the alerting marker and the watched one;
    // crucifers serves only the alerting one. Breadth wins, on purpose --
    // one habit that moves two bad numbers beats one that moves a worse one.
    const ranked = rankByRead(
      assess(all({ ...HEALTHY, bp: 155, vo2max: 36 }), TODAY, HEIGHT),
      GOAL,
    );
    expect(ranked.indexOf('zone2')).toBeLessThan(ranked.indexOf('crucifers'));
  });

  it('rewards a pick that is a lever for more than one bad number', () => {
    // Steps levers waist, weight, bp, rhr and vo2max; with waist and vo2max
    // both out it should outrank a pick serving only one of them.
    const flags = assess(all({ ...HEALTHY, waist: 110, vo2max: 30 }), TODAY, HEIGHT);
    const ranked = rankByRead(flags, GOAL);
    expect(ranked.indexOf('steps')).toBeLessThan(ranked.indexOf('oats'));
  });

  it('ignores markers that were never measured', () => {
    // An empty log flags everything as never-measured, which must not vote.
    expect(rankByRead(assess({}, TODAY, HEIGHT), GOAL)).toEqual(GOAL);
  });
});

describe('hasVerdict', () => {
  it('is false when nothing is out of range', () => {
    expect(hasVerdict(assess(all(HEALTHY), TODAY, HEIGHT))).toBe(false);
    expect(hasVerdict(assess({}, TODAY, HEIGHT))).toBe(false);
  });

  it('is true once a reading is outside its band', () => {
    expect(hasVerdict(assess(all({ ...HEALTHY, bp: 142 }), TODAY, HEIGHT))).toBe(true);
  });
});

describe('uncoveredLever', () => {
  const flagsFor = (values: Record<string, number>) => assess(all(values), TODAY, HEIGHT);

  it('suggests the top lever of the worst marker', () => {
    const found = uncoveredLever(flagsFor({ ...HEALTHY, bp: 155 }), [], []);
    expect(found?.flag.marker.id).toBe('bp');
    // Blood pressure's own first lever, not whatever ranks highest overall.
    expect(found?.pickId).toBe('crucifers');
  });

  // The bug: it kept proposing swaps forever, because the old code searched a
  // full ranking of all twelve picks and three are ever active.
  it('goes quiet once every flagged marker has its top lever active', () => {
    const flags = flagsFor({ ...HEALTHY, bp: 155, waist: 110, vo2max: 30 });
    const tops = [...new Set(flags.filter((f) => f.kind === 'out-of-range').map((f) => f.marker.levers[0]))];
    expect(uncoveredLever(flags, tops, [])).toBe(null);
  });

  it('moves on to the next flagged marker once the first is covered', () => {
    const flags = flagsFor({ ...HEALTHY, bp: 155, vo2max: 30 });
    const first = uncoveredLever(flags, [], [])!;
    const second = uncoveredLever(flags, [first.pickId], [])!;
    expect(second.flag.marker.id).not.toBe(first.flag.marker.id);
    expect(second.pickId).not.toBe(first.pickId);
  });

  it('only ever names a lever of the marker it blames', () => {
    const flags = flagsFor({ ...HEALTHY, bp: 155, waist: 110, vo2max: 30 });
    let active: string[] = [];
    for (let i = 0; i < 10; i++) {
      const found = uncoveredLever(flags, active, []);
      if (!found) break;
      expect(found.flag.marker.levers).toContain(found.pickId);
      active = [...active, found.pickId];
    }
    // And it terminated rather than running the full ten.
    expect(uncoveredLever(flags, active, [])).toBe(null);
  });

  it('respects a dismissal and carries on to the next marker', () => {
    const flags = flagsFor({ ...HEALTHY, bp: 155, vo2max: 30 });
    const first = uncoveredLever(flags, [], [])!;
    const next = uncoveredLever(flags, [], [first.pickId]);
    expect(next?.pickId).not.toBe(first.pickId);
  });

  it('says nothing when no reading is out of range', () => {
    expect(uncoveredLever(flagsFor(HEALTHY), [], [])).toBe(null);
    expect(uncoveredLever(assess({}, TODAY, HEIGHT), [], [])).toBe(null);
  });
});

describe('spareSlots', () => {
  const flags = assess(all({ ...HEALTHY, bp: 155, waist: 110, vo2max: 30 }), TODAY, HEIGHT);
  const tops = [...new Set(flags.filter((f) => f.kind === 'out-of-range').map((f) => f.marker.levers[0]))];

  it('treats a pick doing no covering as spare', () => {
    expect(spareSlots(flags, ['sleep', ...tops.slice(0, 2)])).toEqual(['sleep']);
  });

  it('never offers up a pick that is covering a bad number', () => {
    for (const id of tops) expect(spareSlots(flags, [id])).toEqual([]);
  });

  // The churn loop: swapping a covering pick out just moves the gap, and the
  // prompt returns naming whatever was displaced.
  it('is empty when every slot is already covering something', () => {
    expect(spareSlots(flags, tops)).toEqual([]);
  });

  it('treats everything as spare when nothing is out of range', () => {
    const clean = assess(all(HEALTHY), TODAY, HEIGHT);
    expect(spareSlots(clean, ['sleep', 'protein', 'squat'])).toEqual(['sleep', 'protein', 'squat']);
  });
});
