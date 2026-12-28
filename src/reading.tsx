import { useState } from 'react';
import { bandIndex, bandsOf, type Marker } from './data/markers';
import {
  LIMITS,
  isPlausible,
  latest,
  toDisplay,
  toStored,
  unitLabel,
  type Point,
  type Readings,
  type Units,
} from './lib/readings';

/** The number entry shared by the marker list and the marker page. */
export function ReadingInput({
  marker,
  readings,
  today,
  units,
  onRecord,
}: {
  marker: Marker;
  readings: Readings;
  today: string;
  units: Units;
  onRecord: (date: string, markerId: string, value: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  const stored = readings[today]?.[marker.id];
  const unit = unitLabel(marker, units);

  // Show the draft while editing and the stored value otherwise, so switching
  // units updates the field without clobbering what is being typed.
  const shown =
    draft ?? (stored === undefined ? '' : toDisplay(stored, marker, units).toFixed(marker.decimals));

  function commit(raw: string) {
    const trimmed = raw.trim();
    if (trimmed === '') {
      setDraft(null);
      setRejected(false);
      return onRecord(today, marker.id, null);
    }

    const value = toStored(Number(trimmed), marker, units);
    if (!isPlausible(value, marker.id)) {
      // Keep what was typed: silently reverting looks like a bug, and they
      // need to see what to correct.
      setRejected(true);
      return;
    }

    setDraft(null);
    setRejected(false);
    onRecord(today, marker.id, value);
  }

  const limit = LIMITS[marker.id];

  return (
    <>
      <label className="row" style={{ gap: 10 }}>
        <input
          type="number"
          inputMode="decimal"
          step={marker.decimals > 0 ? '0.1' : '1'}
          min="0"
          placeholder={`Today's ${marker.name.toLowerCase()}`}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
        <span className="unit muted">{unit}</span>
      </label>

      {rejected && limit && (
        <p className="small at-risk">
          That doesn't look like a {marker.name.toLowerCase()}. Expected between{' '}
          {toDisplay(limit.min, marker, units).toFixed(0)} and{' '}
          {toDisplay(limit.max, marker, units).toFixed(0)} {unit}.
        </p>
      )}
    </>
  );
}

/**
 * "1.52× bodyweight", for markers that mean more as a ratio than as a number.
 * Null when the other marker has never been recorded.
 */
export function relativeLabel(marker: Marker, readings: Readings, value: number): string | null {
  if (!marker.relativeTo) return null;
  const base = latest(readings, marker.relativeTo.markerId);
  if (!base || base.value <= 0) return null;
  // Both sides are stored in the same unit, so the ratio needs no conversion.
  return `${(value / base.value).toFixed(2)}× ${marker.relativeTo.noun}`;
}

/** The bands as a row of segments, with the current one marked. */
export function BandScale({
  marker,
  value,
  heightCm = null,
}: {
  marker: Marker;
  value: number | null;
  heightCm?: number | null;
}) {
  const bands = bandsOf(marker, heightCm);
  if (!bands) return null;
  const current = value === null ? -1 : bandIndex(bands, value);

  return (
    <div
      className="bands"
      role="img"
      aria-label={current >= 0 ? `Band: ${bands[current].label}` : 'No reading yet'}
    >
      {bands.map((band, i) => (
        <span
          key={band.label}
          className={`band ${band.tone}${i === current ? ' current' : ''}`}
          title={band.label}
        />
      ))}
    </div>
  );
}

/**
 * Raw readings as dots, the smoothed line on top. The dots are the point: they
 * show how much noise the line is removing.
 */
export function TrendChart({ points, label }: { points: Point[]; label: string }) {
  const W = 320;
  const H = 72;
  const PAD = 4;

  const values = points.flatMap((p) => [p.trend, ...(p.raw === null ? [] : [p.raw])]);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;

  const x = (i: number) => PAD + (i / Math.max(1, points.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - lo) / span) * (H - PAD * 2);

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.trend).toFixed(1)}`)
    .join(' ');

  return (
    <svg className="trend" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      {points.map((p, i) =>
        p.raw === null ? null : (
          <circle key={p.date} cx={x(i)} cy={y(p.raw)} r="1.6" className="trend-dot" />
        ),
      )}
      <path d={line} className="trend-line" />
    </svg>
  );
}

/** "−1.4 kg", "+2 mmHg", or a dash. Direction-aware colouring. */
export function Delta({
  marker,
  value,
  units,
  label,
}: {
  marker: Marker;
  value: number | null;
  units: Units;
  label: string;
}) {
  if (value === null) return <span className="muted">{label}: not yet</span>;

  const shown = toDisplay(Math.abs(value), marker, units);
  const rounded = Number(shown.toFixed(marker.decimals));
  if (rounded === 0) return <span className="muted">{label}: no change</span>;

  const improving = marker.better === 'lower' ? value < 0 : value > 0;
  return (
    <span className={improving ? 'improving' : 'muted'}>
      {label}: {value > 0 ? '+' : '−'}
      {rounded.toFixed(marker.decimals)} {unitLabel(marker, units)}
    </span>
  );
}
