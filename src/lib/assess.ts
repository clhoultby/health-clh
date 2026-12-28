import { bandFor, MARKERS, type Marker, type Tone } from '../data/markers';
import { latest, staleness, type Readings } from './readings';

// The read across all the markers at once.
//
// Deliberately not a composite score. Adding a blood pressure to a VO2max
// produces a number with no units and no evidence behind it, and the
// precision it implies is fake. What is defensible is a shortlist: what is
// out of range, what has gone stale, and what to do about each.

export type Flag = {
  marker: Marker;
  kind: 'out-of-range' | 'never-measured' | 'overdue';
  tone: Tone;
  detail: string;
};

/** Worse first; ties broken by the order markers are declared, which is leverage order. */
const SEVERITY: Record<Flag['kind'], number> = {
  'out-of-range': 0,
  'never-measured': 1,
  overdue: 2,
};

const TONE_RANK: Record<Tone, number> = { alert: 0, watch: 1, ok: 2, good: 3 };

/**
 * A reading is overdue past twice its cadence -- once is a nudge too early,
 * and nagging is how people stop opening the page.
 */
const OVERDUE_FACTOR = 2;

export function assess(readings: Readings, today: string, heightCm: number | null): Flag[] {
  const flags: Flag[] = [];

  for (const marker of MARKERS) {
    const last = latest(readings, marker.id);

    if (!last) {
      flags.push({
        marker,
        kind: 'never-measured',
        tone: 'watch',
        detail: `Never measured. ${marker.kit}`,
      });
      continue;
    }

    const band = bandFor(marker, last.value, heightCm);
    if (band && (band.tone === 'watch' || band.tone === 'alert')) {
      flags.push({ marker, kind: 'out-of-range', tone: band.tone, detail: band.label });
      continue;
    }

    const age = staleness(readings, marker.id, today) ?? 0;
    if (age > marker.cadence * OVERDUE_FACTOR) {
      flags.push({
        marker,
        kind: 'overdue',
        tone: 'ok',
        detail: `Last measured ${age} days ago`,
      });
    }
  }

  const order = new Map(MARKERS.map((m, i) => [m.id, i]));
  return flags.sort(
    (a, b) =>
      SEVERITY[a.kind] - SEVERITY[b.kind] ||
      TONE_RANK[a.tone] - TONE_RANK[b.tone] ||
      order.get(a.marker.id)! - order.get(b.marker.id)!,
  );
}

/** Markers that have a reading sitting in a good or ok band. */
export function settled(readings: Readings, heightCm: number | null): Marker[] {
  return MARKERS.filter((marker) => {
    const last = latest(readings, marker.id);
    if (!last) return false;
    const band = bandFor(marker, last.value, heightCm);
    return band !== null && (band.tone === 'good' || band.tone === 'ok');
  });
}
