import { describe, expect, it } from 'vitest';
import { bandFor, MARKERS, markersMovedBy, MARKER_BY_ID } from './markers';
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
