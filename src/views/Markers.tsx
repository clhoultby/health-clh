import { useState } from 'react';
import { Masthead, SiteFooter } from '../components';
import { bandFor, bandsOf, MARKERS, type Marker } from '../data/markers';
import { BandScale, Delta, ReadingInput, relativeLabel, TrendChart } from '../reading';
import { Link } from '../router';
import { Assessment } from './Assessment';
import { Mismatch } from './Mismatch';
import { HeightField } from './HeightField';
import type { Settings } from '../lib/settings';
import type { Log } from '../lib/streak';
import {
  changeOver,
  daysTracked,
  latest,
  nextBandLabel,
  series,
  staleness,
  toDisplay,
  unitLabel,
  type Readings,
  type Units,
} from '../lib/readings';

const CHART_DAYS = 90;

/** 90 days, or the whole run if it's shorter -- so the figure always fills in. */
function longWindow(readings: Readings, markerId: string, today: string): number {
  return Math.min(CHART_DAYS, Math.max(1, daysTracked(readings, today, markerId) - 1));
}

export function MarkersView({
  readings,
  today,
  units,
  heightCm,
  onRecord,
  onUnits,
  onHeight,
  onClear,
  settings,
  log,
  onActivate,
  onSwap,
  onDismiss,
}: {
  readings: Readings;
  today: string;
  units: Units;
  heightCm: number | null;
  onRecord: (date: string, markerId: string, value: number | null) => void;
  onUnits: (units: Units) => void;
  onHeight: (cm: number | null) => void;
  onClear: () => void;
  settings: Settings;
  log: Log;
  onActivate: (id: string) => void;
  onSwap: (outId: string, inId: string) => void;
  onDismiss: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const measured = MARKERS.filter((m) => latest(readings, m.id) !== null).length;

  return (
    <main className="page">
      <Masthead
        title="Where you are"
        sub="Six numbers you can measure yourself. The picks are what you do about them."
      />

      {measured === 0 && (
        <div className="unlock" style={{ marginBottom: 18, textAlign: 'left' }}>
          <p className="prose small">
            Nothing measured yet. You already have everything you need for{' '}
            <strong>blood pressure</strong>, <strong>waist</strong> and <strong>weight</strong> —
            and blood pressure is the one worth doing first. One number taken today is worth more
            than a pick you read about.
          </p>
        </div>
      )}

      {/* Prominent while it is missing, because without it waist falls back to
          a cruder measure. Once set it drops to the settings block below --
          it is a one-time answer, not something to scroll past every visit. */}
      {heightCm === null && (
        <div style={{ marginBottom: 18 }}>
          <HeightField heightCm={heightCm} units={units} onHeight={onHeight} />
        </div>
      )}

      <div className="stack" style={{ marginBottom: 18 }}>
        <Assessment readings={readings} today={today} heightCm={heightCm} units={units} />
        <Mismatch
          readings={readings}
          log={log}
          settings={settings}
          today={today}
          onActivate={onActivate}
          onSwap={onSwap}
          onDismiss={onDismiss}
        />
      </div>

      <div className="stack">
        {MARKERS.map((marker) => (
          <MarkerCard
            key={marker.id}
            marker={marker}
            readings={readings}
            today={today}
            units={units}
            heightCm={heightCm}
            onRecord={onRecord}
          />
        ))}
      </div>

      <div className="stack tight" style={{ marginTop: 26 }}>
        <span className="section-title">Display</span>
        <div className="segmented wide">
          {(['metric', 'imperial'] as Units[]).map((u) => (
            <button key={u} className={units === u ? 'selected' : ''} onClick={() => onUnits(u)}>
              {u === 'metric' ? 'kg / cm' : 'lb / in'}
            </button>
          ))}
        </div>
        {heightCm !== null && (
          <HeightField heightCm={heightCm} units={units} onHeight={onHeight} />
        )}
      </div>

      <div className="stack tight" style={{ marginTop: 26 }}>
        {confirming ? (
          <>
            <p className="small muted">
              This erases every reading on this device. Your picks and ticks are untouched. There is
              no backup.
            </p>
            <div className="row">
              <button
                className="btn"
                onClick={() => {
                  onClear();
                  setConfirming(false);
                }}
              >
                Yes, erase them
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          measured > 0 && (
            <button className="btn ghost" onClick={() => setConfirming(true)}>
              Erase measurements
            </button>
          )
        )}
      </div>

      <SiteFooter />
    </main>
  );
}

function MarkerCard({
  marker,
  readings,
  today,
  units,
  heightCm,
  onRecord,
}: {
  marker: Marker;
  readings: Readings;
  today: string;
  units: Units;
  heightCm: number | null;
  onRecord: (date: string, markerId: string, value: number | null) => void;
}) {
  const last = latest(readings, marker.id);
  const days = staleness(readings, marker.id, today);
  const band = last ? bandFor(marker, last.value, heightCm) : null;
  const points = series(readings, marker.id, today, CHART_DAYS);

  const shown = (value: number) => toDisplay(value, marker, units).toFixed(marker.decimals);

  return (
    <section className="card stack tight">
      <div className="row between">
        <span className="eyebrow">{marker.name}</span>
        {band && <span className={`chip tone-${band.tone}`}>{band.label}</span>}
      </div>

      <Link to={`/markers/${marker.id}`} style={{ textDecoration: 'none' }}>
        <div className="row baseline" style={{ gap: 6 }}>
          <span className="stat big">{last ? shown(last.value) : '—'}</span>
          <span className="small muted">{unitLabel(marker, units)}</span>
          {last && relativeLabel(marker, readings, last.value) && (
            <span className="small muted">· {relativeLabel(marker, readings, last.value)}</span>
          )}
          <span className="small muted" style={{ marginLeft: 'auto' }}>
            {days === null ? 'never measured' : days === 0 ? 'today' : `${days} ${days === 1 ? 'day' : 'days'} ago`}
            {' ›'}
          </span>
        </div>
      </Link>

      <BandScale marker={marker} value={last?.value ?? null} heightCm={heightCm} />

      {last && nextBandLabel(marker, last.value, heightCm, units) && (
        <span className="small next-band">
          {nextBandLabel(marker, last.value, heightCm, units)}
        </span>
      )}

      <ReadingInput
        marker={marker}
        readings={readings}
        today={today}
        units={units}
        onRecord={onRecord}
      />

      {points.length > 1 && (
        <>
          <TrendChart
            points={points}
            label={`${marker.name} trend, ${shown(points[0].trend)} to ${shown(points[points.length - 1].trend)} ${unitLabel(marker, units)}`}
          />
          <div className="row between small">
            <Delta
              marker={marker}
              value={changeOver(readings, marker.id, today, 30)}
              units={units}
              label="30 days"
            />
            <Delta
              marker={marker}
              value={changeOver(readings, marker.id, today, longWindow(readings, marker.id, today))}
              units={units}
              label={daysTracked(readings, today, marker.id) <= CHART_DAYS ? 'All time' : '90 days'}
            />
          </div>
        </>
      )}
    </section>
  );
}
