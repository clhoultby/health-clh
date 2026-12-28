import { describe, expect, it } from 'vitest';
import { bandFor, bandIndex, bandsOf, MARKERS, markersMovedBy, MARKER_BY_ID, nextBand } from './markers';
import { BY_ID } from './picks';

describe('markers', () => {
  it('has unique ids', () => {
    expect(new Set(MARKERS.map((m) => m.id)).size).toBe(MARKERS.length);
  });

  it('cites a source and names its own limits', () => {
    for (const marker of MARKERS) {
      expect(marker.evidence.length, marker.id).toBeGreaterThan(0);
      expect(marker.caveat.length, marker.id).toBeGreaterThan(40);
      for (const source of marker.evidence) expect(source.url, marker.id).toMatch(/^https:\/\//);
    }
  });

  // A lever pointing at a pick that doesn't exist would render an empty list.
  it('only lists levers that are real picks', () => {
    for (const marker of MARKERS) {
      expect(marker.levers.length, marker.id).toBeGreaterThan(0);
      for (const id of marker.levers) expect(BY_ID.has(id), `${marker.id} -> ${id}`).toBe(true);
    }
  });
});

describe('bands', () => {
  it('ascend and end open, so every value lands somewhere', () => {
    for (const marker of MARKERS) {
      if (!marker.bands) continue;
      const cuts = marker.bands.map((b) => b.upTo);
      expect(cuts.at(-1), marker.id).toBe(null);
      expect(cuts.slice(0, -1).every((c) => c !== null), marker.id).toBe(true);

      const finite = cuts.slice(0, -1) as number[];
      const ascending = finite.every((c, i) => i === 0 || c > finite[i - 1]);
      expect(ascending, `${marker.id} bands must ascend`).toBe(true);
    }
  });

  it('classifies values at and either side of every cutoff', () => {
    const bp = MARKER_BY_ID.get('bp')!;
    expect(bandFor(bp, 118)?.label).toBe('Optimal');
    expect(bandFor(bp, 119)?.label).toBe('Optimal');
    expect(bandFor(bp, 120)?.label).toBe('Normal');
    // NICE's home-monitoring threshold is 135, not the clinic 140.
    expect(bandFor(bp, 134)?.label).toBe('Normal');
    expect(bandFor(bp, 135)?.label).toContain('Stage 1');
    expect(bandFor(bp, 150)?.label).toContain('Stage 2');
  });

  it('reads higher-is-better markers the right way up', () => {
    const vo2 = MARKER_BY_ID.get('vo2max')!;
    expect(bandFor(vo2, 30)?.tone).toBe('alert');
    expect(bandFor(vo2, 55)?.tone).toBe('good');
  });

  it('uses the verified male waist thresholds', () => {
    const waist = MARKER_BY_ID.get('waist')!;
    expect(bandFor(waist, 93)?.label).toBe('Low risk');
    expect(bandFor(waist, 95)?.label).toBe('Increased risk');
    expect(bandFor(waist, 103)?.label).toBe('High risk');
  });

  it('returns null where no bands were published', () => {
    for (const id of ['squat5rm', 'weight']) {
      const marker = MARKER_BY_ID.get(id)!;
      expect(marker.bands, id).toBeUndefined();
      expect(bandFor(marker, 50), id).toBe(null);
    }
  });
});

describe('relativeTo', () => {
  it('only points at markers that exist and share a unit', () => {
    for (const marker of MARKERS) {
      if (!marker.relativeTo) continue;
      const base = MARKER_BY_ID.get(marker.relativeTo.markerId);
      expect(base, marker.id).toBeDefined();
      // A ratio across different units would be meaningless.
      expect(base!.convert, marker.id).toBe(marker.convert);
    }
  });
});

describe('markersMovedBy', () => {
  it('finds markers from the pick side', () => {
    expect(markersMovedBy('zone2').map((m) => m.id)).toContain('vo2max');
    expect(markersMovedBy('squat').map((m) => m.id)).toContain('squat5rm');
  });

  it('is empty for a pick wired to nothing', () => {
    expect(markersMovedBy('full-rom')).toEqual([]);
  });
});

describe('bandIndex', () => {
  const waist = MARKER_BY_ID.get('waist')!;
  const HEIGHT = 178;

  // The bug: BandScale rendered one bands array and asked bandFor for the
  // current band, which built a second array. Identity never matched, so the
  // highlight never appeared for waist once a height was set.
  it('height-aware bands are freshly built, so identity cannot be used', () => {
    const a = bandsOf(waist, HEIGHT)!;
    const b = bandsOf(waist, HEIGHT)!;
    expect(a).not.toBe(b);
    expect(a[2]).not.toBe(b[2]);
    expect(a).toEqual(b);
  });

  it('finds the position of the band a value falls in', () => {
    const bands = bandsOf(waist, HEIGHT)!;
    // 0.5 x 178 = 89.0, 0.6 x 178 = 106.8
    expect(bandIndex(bands, 85)).toBe(0);
    expect(bandIndex(bands, 95)).toBe(1);
    expect(bandIndex(bands, 111)).toBe(2);
  });

  it('marks 111 cm on a 178 cm frame as the top band', () => {
    const bands = bandsOf(waist, HEIGHT)!;
    const i = bandIndex(bands, 111);
    expect(bands[i].tone).toBe('alert');
    expect(bands[i].label).toContain('High');
  });

  it('agrees with bandFor for every marker and band', () => {
    for (const marker of MARKERS) {
      for (const height of [null, HEIGHT]) {
        const bands = bandsOf(marker, height);
        if (!bands) continue;
        for (const probe of [10, 50, 89, 95, 106, 111, 140, 300]) {
          const i = bandIndex(bands, probe);
          expect(bands[i], `${marker.id} @ ${probe}`).toEqual(bandFor(marker, probe, height));
        }
      }
    }
  });

  it('always lands somewhere, since the last band is open', () => {
    for (const marker of MARKERS) {
      const bands = bandsOf(marker, HEIGHT);
      if (!bands) continue;
      expect(bandIndex(bands, Number.MAX_SAFE_INTEGER), marker.id).toBe(bands.length - 1);
    }
  });
});

describe('nextBand', () => {
  const waist = MARKER_BY_ID.get('waist')!;
  const bp = MARKER_BY_ID.get('bp')!;
  const vo2 = MARKER_BY_ID.get('vo2max')!;
  const HEIGHT = 181;

  it('measures to the band below when lower is better', () => {
    // 0.6 x 181 = 108.6, so 111 is 2.5 away from leaving the worst band.
    const next = nextBand(waist, 111, HEIGHT)!;
    expect(next.band.label).toContain('Increased');
    expect(next.distance).toBeCloseTo(2.45, 1);
    expect(next.target).toBeCloseTo(108.55, 2);
  });

  it('measures to the band above when higher is better', () => {
    // VO2max Fair ends at 39.7, so 36 needs 3.7 to reach Average.
    const next = nextBand(vo2, 36)!;
    expect(next.band.label).toBe('Average');
    expect(next.distance).toBeCloseTo(3.7, 1);
  });

  it('is null in the best band, in either direction', () => {
    expect(nextBand(waist, 80, HEIGHT)).toBe(null);
    expect(nextBand(bp, 110)).toBe(null);
    expect(nextBand(vo2, 60)).toBe(null);
  });

  it('is null for markers with no bands at all', () => {
    expect(nextBand(MARKER_BY_ID.get('squat5rm')!, 100)).toBe(null);
    expect(nextBand(MARKER_BY_ID.get('weight')!, 96)).toBe(null);
  });

  it('always reports a positive distance, from every band of every marker', () => {
    for (const marker of MARKERS) {
      for (const height of [null, HEIGHT]) {
        const bands = bandsOf(marker, height);
        if (!bands) continue;
        for (const probe of [1, 35, 60, 95, 111, 148, 200]) {
          const next = nextBand(marker, probe, height);
          if (next) expect(next.distance, `${marker.id} @ ${probe}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('moves you into the band it names', () => {
    for (const marker of MARKERS) {
      const bands = bandsOf(marker, HEIGHT);
      if (!bands) continue;
      for (const probe of [35, 95, 111, 148]) {
        const next = nextBand(marker, probe, HEIGHT);
        if (!next) continue;
        // Reaching the target lands you in the promised band.
        const landed = marker.better === 'lower' ? next.target : next.target + 0.01;
        expect(bands[bandIndex(bands, landed)].label, `${marker.id} @ ${probe}`).toBe(next.band.label);
      }
    }
  });

  it('tracks height: the same waist is a worse verdict on a shorter frame', () => {
    expect(bandFor(waist, 111, 190)!.label).toContain('Increased');
    expect(bandFor(waist, 111, 170)!.label).toContain('High');
  });

  it('tracks height: reaching a given band is further on a shorter frame', () => {
    // Distance to the *same* destination. Comparing raw distances across
    // heights is meaningless, because a taller frame may already be a band
    // better and therefore aiming at a harder target.
    const healthyTarget = (h: number) => bandsOf(waist, h)![0].upTo as number;
    expect(111 - healthyTarget(170)).toBeGreaterThan(111 - healthyTarget(190));
  });
});
