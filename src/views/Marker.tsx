import { BackLink, GradeChip, SiteFooter } from '../components';
import { bandFor, bandIndex, bandsOf, type Marker } from '../data/markers';
import { BY_ID } from '../data/picks';
import { BandScale, Delta, ReadingInput, relativeLabel, TrendChart } from '../reading';
import { Link } from '../router';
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
import type { Settings } from '../lib/settings';

const CHART_DAYS = 90;

/** 90 days, or the whole run if it's shorter -- so the figure always fills in. */
function longWindow(readings: Readings, markerId: string, today: string): number {
  return Math.min(CHART_DAYS, Math.max(1, daysTracked(readings, today, markerId) - 1));
}

export function MarkerView({
  marker,
  readings,
  settings,
  today,
  units,
  onRecord,
}: {
  marker: Marker;
  readings: Readings;
  settings: Settings;
  today: string;
  units: Units;
  onRecord: (date: string, markerId: string, value: number | null) => void;
}) {
  const last = latest(readings, marker.id);
  const days = staleness(readings, marker.id, today);
  const heightCm = settings.heightCm;
  const band = last ? bandFor(marker, last.value, heightCm) : null;
  const bands = bandsOf(marker, heightCm);
  const currentBand = bands && last ? bandIndex(bands, last.value) : -1;
  const points = series(readings, marker.id, today, CHART_DAYS);
  const unit = unitLabel(marker, units);
  const shown = (value: number) => toDisplay(value, marker, units).toFixed(marker.decimals);

  const levers = marker.levers.flatMap((id) => BY_ID.get(id) ?? []);

  return (
    <main className="page">
      <BackLink to="/markers">Where you are</BackLink>

      <header className="masthead" style={{ marginTop: 14 }}>
        <span className="eyebrow">{marker.name}</span>
        <h1>{last ? `${shown(last.value)} ${unit}` : 'Not measured yet'}</h1>
        <div className="row wrap" style={{ marginTop: 6 }}>
          {band && <span className={`chip tone-${band.tone}`}>{band.label}</span>}
          {last && relativeLabel(marker, readings, last.value) && (
            <span className="chip">{relativeLabel(marker, readings, last.value)}</span>
          )}
          {last && nextBandLabel(marker, last.value, heightCm, units) && (
            <span className="chip next-chip">
              {nextBandLabel(marker, last.value, heightCm, units)}
            </span>
          )}
          <span className="small muted">
            {days === null
              ? 'No reading recorded'
              : days === 0
                ? 'Measured today'
                : `Last measured ${days} ${days === 1 ? 'day' : 'days'} ago`}
          </span>
        </div>
      </header>

      <div className="stack loose">
        <section className="card stack tight">
          <BandScale marker={marker} value={last?.value ?? null} heightCm={heightCm} />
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
                label={`${marker.name} trend, ${shown(points[0].trend)} to ${shown(points[points.length - 1].trend)} ${unit}`}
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

        <p className="claim-box">{marker.claim}</p>

        <section className="stack tight">
          <h2 className="section-title">How to measure it</h2>
          <p className="prose">{marker.how}</p>
          <p className="prose muted small">{marker.kit}</p>
        </section>

        {bands && (
          <section className="stack tight">
            <h2 className="section-title">What the number means</h2>
            <ul className="runners">
              {bands.map((b, i) => {
                const lower = i === 0 ? null : (bands[i - 1].upTo as number);
                // Step by the marker's own precision: +0.1 on a whole-number
                // marker rounds straight back down and prints 119-134.
                const step = 10 ** -marker.decimals;
                const range =
                  b.upTo === null
                    ? `${shown(lower! + step)} ${unit} and above`
                    : lower === null
                      ? `Up to ${shown(b.upTo)} ${unit}`
                      : `${shown(lower + step)}–${shown(b.upTo)} ${unit}`;
                return (
                  <li key={b.label} className={i === currentBand ? 'current-band' : undefined}>
                    <strong className={`tone-text-${b.tone}`}>{b.label}</strong>
                    <p>{range}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="stack tight">
          <h2 className="section-title">Why it matters</h2>
          <div>
            {marker.why.map((para) => (
              <p key={para.slice(0, 32)} className="prose">
                {para}
              </p>
            ))}
          </div>
        </section>

        <section className="stack tight">
          <h2 className="section-title">What moves it</h2>
          <p className="prose muted small">
            Strongest first. These are picks from the library — tap through for the evidence behind
            each one.
          </p>
          <div className="stack tight">
            {levers.map((pick) => {
              const active = pick.id in settings.addedAt;
              return (
                <Link key={pick.id} to={`/picks/${pick.id}`} className="card pick-link">
                  <div className="row between">
                    <span className="eyebrow">{pick.category}</span>
                    <span className="row" style={{ gap: 6 }}>
                      {active && <span className="chip active-chip">Active</span>}
                      <GradeChip grade={pick.grade} />
                    </span>
                  </div>
                  <h3 style={{ margin: '2px 0 4px' }}>{pick.name}</h3>
                  <p className="claim">{pick.doseShort}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="stack tight">
          <h2 className="section-title">The evidence</h2>
          <ul className="sources">
            {marker.evidence.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span>{source.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="stack tight">
          <h2 className="section-title">What this number doesn't tell you</h2>
          <p className="prose muted">{marker.caveat}</p>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
