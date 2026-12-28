import { useState } from 'react';
import { Masthead, SiteFooter } from '../components';
import {
  changeOver,
  daysTracked,
  isPlausible,
  LIMITS,
  series,
  SMOOTHING,
  toDisplay,
  toStored,
  trendAt,
  UNIT_LABEL,
  type BodyLog,
  type Measure,
  type Units,
} from '../lib/body';

const CHART_DAYS = 90;
const DECIMALS: Record<Measure, number> = { weight: 1, waist: 1 };

const TITLE: Record<Measure, string> = { weight: 'Weight', waist: 'Waist' };

export function BodyView({
  body,
  today,
  units,
  onRecord,
  onUnits,
  onClear,
}: {
  body: BodyLog;
  today: string;
  units: Units;
  onRecord: (date: string, measure: Measure, value: number | null) => void;
  onUnits: (units: Units) => void;
  onClear: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const tracked = daysTracked(body, today);

  return (
    <main className="page">
      <Masthead
        title="Body"
        sub="Weigh daily, read weekly. A single day's weight is mostly water."
      />

      <div className="segmented wide" style={{ marginBottom: 18 }}>
        {(['metric', 'imperial'] as Units[]).map((u) => (
          <button key={u} className={units === u ? 'selected' : ''} onClick={() => onUnits(u)}>
            {u === 'metric' ? 'kg / cm' : 'lb / in'}
          </button>
        ))}
      </div>

      <div className="stack">
        {(['weight', 'waist'] as Measure[]).map((measure) => (
          <MeasureCard
            key={measure}
            measure={measure}
            body={body}
            today={today}
            units={units}
            onRecord={onRecord}
          />
        ))}
      </div>

      {tracked > 0 && tracked < SMOOTHING && (
        <p className="small muted" style={{ marginTop: 16, lineHeight: 1.6 }}>
          {tracked} {tracked === 1 ? 'day' : 'days'} in. The trend line needs about {SMOOTHING}{' '}
          before it means anything — until then it is just today's number again.
        </p>
      )}

      <div className="stack tight" style={{ marginTop: 26 }}>
        {confirming ? (
          <>
            <p className="small muted">
              This erases every weight and waist reading on this device. Your picks and ticks are
              untouched. There is no backup.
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
          Object.keys(body).length > 0 && (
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

function MeasureCard({
  measure,
  body,
  today,
  units,
  onRecord,
}: {
  measure: Measure;
  body: BodyLog;
  today: string;
  units: Units;
  onRecord: (date: string, measure: Measure, value: number | null) => void;
}) {
  const unit = UNIT_LABEL[units][measure];
  const stored = body[today]?.[measure];
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  // The field shows the draft while being edited, and the stored value otherwise,
  // so switching units updates it without clobbering what is being typed.
  const shown =
    draft ?? (stored === undefined ? '' : toDisplay(stored, measure, units).toFixed(DECIMALS[measure]));

  function commit(raw: string) {
    const trimmed = raw.trim();
    if (trimmed === '') {
      setDraft(null);
      setRejected(false);
      return onRecord(today, measure, null);
    }

    const stored = toStored(Number(trimmed), measure, units);
    if (!isPlausible(stored, measure)) {
      // Keep what was typed on screen: silently reverting looks like a bug,
      // and the person needs to see what to correct.
      setRejected(true);
      return;
    }

    setDraft(null);
    setRejected(false);
    onRecord(today, measure, stored);
  }

  const trend = trendAt(body, measure, today);
  const points = series(body, measure, today, CHART_DAYS);

  return (
    <section className="card stack tight">
      <div className="row between">
        <span className="section-title">{TITLE[measure]}</span>
        <span className="small muted">
          {trend === null
            ? 'No readings yet'
            : `${toDisplay(trend, measure, units).toFixed(DECIMALS[measure])} ${unit} trend`}
        </span>
      </div>

      <label className="row" style={{ gap: 10 }}>
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0"
          placeholder={`Today's ${TITLE[measure].toLowerCase()}`}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
        <span className="unit muted">{unit}</span>
      </label>

      {rejected && (
        <p className="small at-risk">
          That doesn't look like a {TITLE[measure].toLowerCase()}. Expected between{' '}
          {toDisplay(LIMITS[measure].min, measure, units).toFixed(0)} and{' '}
          {toDisplay(LIMITS[measure].max, measure, units).toFixed(0)} {unit}.
        </p>
      )}

      {points.length > 1 && <TrendChart points={points} measure={measure} units={units} />}

      <div className="row between small muted">
        <Change body={body} measure={measure} today={today} days={30} units={units} />
        {/* Before three months there is no 90-day figure, so show the whole
            run instead of a placeholder that never fills in. */}
        <Change
          body={body}
          measure={measure}
          today={today}
          days={Math.min(CHART_DAYS, Math.max(1, daysTracked(body, today) - 1))}
          units={units}
          label={daysTracked(body, today) <= CHART_DAYS ? 'All time' : undefined}
        />
      </div>
    </section>
  );
}

function Change({
  body,
  measure,
  today,
  days,
  units,
  label,
}: {
  body: BodyLog;
  measure: Measure;
  today: string;
  days: number;
  units: Units;
  label?: string;
}) {
  const name = label ?? `${days} days`;
  const delta = changeOver(body, measure, today, days);
  if (delta === null) return <span>{name}: not yet</span>;

  const shown = toDisplay(Math.abs(delta), measure, units);
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return (
    <span>
      {name}: {sign}
      {shown.toFixed(DECIMALS[measure])} {UNIT_LABEL[units][measure]}
    </span>
  );
}

/**
 * Raw readings as dots, the smoothed line on top. The dots are the point: they
 * show how much noise the line is removing, which is the whole argument for
 * not reading anything into a single morning.
 */
function TrendChart({
  points,
  measure,
  units,
}: {
  points: { date: string; raw: number | null; trend: number }[];
  measure: Measure;
  units: Units;
}) {
  const W = 320;
  const H = 90;
  const PAD = 4;

  const values = points.flatMap((p) => [p.trend, ...(p.raw === null ? [] : [p.raw])]);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;

  const x = (i: number) => PAD + (i / Math.max(1, points.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - lo) / span) * (H - PAD * 2);

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.trend).toFixed(1)}`).join(' ');

  const first = toDisplay(points[0].trend, measure, units).toFixed(DECIMALS[measure]);
  const last = toDisplay(points[points.length - 1].trend, measure, units).toFixed(DECIMALS[measure]);

  return (
    <svg
      className="trend"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`${TITLE[measure]} trend, ${first} to ${last} ${UNIT_LABEL[units][measure]} over ${points.length} days`}
    >
      {points.map((p, i) =>
        p.raw === null ? null : (
          <circle key={p.date} cx={x(i)} cy={y(p.raw)} r="1.6" className="trend-dot" />
        ),
      )}
      <path d={line} className="trend-line" />
    </svg>
  );
}
