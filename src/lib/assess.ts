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

/**
 * Picks ranked by how much they would move the numbers that are actually out
 * of range, with the goal ranking as the tail-breaker. Returns a full ordering
 * so it can seed onboarding whether or not anything has been measured.
 *
 * A pick that is the top lever for an alerting marker outranks one that is the
 * third lever for a merely watched marker. Nothing here is a measurement -- it
 * is an ordering of judgements -- but it is at least an ordering of judgements
 * about *your* numbers rather than about a goal you picked from three options.
 */
export function rankByRead(flags: Flag[], goalOrder: string[]): string[] {
  const score = new Map<string, number>();

  for (const flag of flags) {
    // Only a reading that is genuinely out of range earns a say. A marker you
    // have never measured says nothing about which pick to take up.
    if (flag.kind !== 'out-of-range') continue;
    const weight = flag.tone === 'alert' ? 3 : 2;
    flag.marker.levers.forEach((id, i) => {
      // Earlier levers are the stronger ones for that marker.
      score.set(id, (score.get(id) ?? 0) + weight / (i + 1));
    });
  }

  const goalRank = new Map(goalOrder.map((id, i) => [id, i]));
  return [...new Set([...score.keys(), ...goalOrder])].sort(
    (a, b) =>
      (score.get(b) ?? 0) - (score.get(a) ?? 0) ||
      (goalRank.get(a) ?? 999) - (goalRank.get(b) ?? 999),
  );
}

/** True when any reading is out of range, so the read has something to say. */
export function hasVerdict(flags: Flag[]): boolean {
  return flags.some((f) => f.kind === 'out-of-range');
}

/**
 * The one swap worth proposing: the first out-of-range marker whose own
 * top lever is not already active.
 *
 * Scoped to each marker's *own* first lever rather than a global ranking,
 * for two reasons. It terminates -- there are only as many candidates as
 * there are bad numbers, so taking them silences the prompt, where searching
 * a full ordering of twelve picks never runs out while only three are active.
 * And it keeps the claim honest: the pick named is always a lever for the
 * marker being blamed.
 */
export function uncoveredLever(
  flags: Flag[],
  activeIds: string[],
  dismissedIds: string[],
): { flag: Flag; pickId: string } | null {
  for (const flag of flags) {
    if (flag.kind !== 'out-of-range') continue;

    const top = flag.marker.levers[0];
    if (!top || activeIds.includes(top) || dismissedIds.includes(top)) continue;

    return { flag, pickId: top };
  }
  return null;
}

/**
 * Active picks that are not the top lever of any out-of-range marker, so
 * giving one up costs no coverage.
 *
 * Without this the swap list offers picks that are themselves doing the work,
 * and trading one lever for another just moves the gap -- the prompt comes
 * straight back naming whatever you displaced. When nothing is spare, there
 * is no useful swap to propose and the prompt should hold its tongue.
 */
export function spareSlots(flags: Flag[], activeIds: string[]): string[] {
  const covering = new Set(
    flags
      .filter((f) => f.kind === 'out-of-range')
      .map((f) => f.marker.levers[0])
      .filter((id): id is string => Boolean(id)),
  );
  return activeIds.filter((id) => !covering.has(id));
}
