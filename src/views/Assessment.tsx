import { assess, settled } from '../lib/assess';
import { MARKERS } from '../data/markers';
import { BY_ID } from '../data/picks';
import { Link } from '../router';
import { latest, nextBandLabel, type Readings, type Units } from '../lib/readings';

/**
 * The read across all six markers. Not a score: adding a blood pressure to a
 * VO2max gives a number with no units and no evidence, and the precision it
 * implies is fake. A shortlist is defensible; a single figure is not.
 */
export function Assessment({
  readings,
  today,
  heightCm,
  units,
}: {
  readings: Readings;
  today: string;
  heightCm: number | null;
  units: Units;
}) {
  const flags = assess(readings, today, heightCm);
  const ok = settled(readings, heightCm);

  if (flags.length === 0) {
    return (
      <section className="card stack tight assessment">
        <span className="section-title">The read</span>
        <p className="prose">
          Everything measured is in range and current. Nothing here needs attention — which is the
          point of measuring, and is also the least interesting this page will ever be.
        </p>
      </section>
    );
  }

  const unmeasured = flags.filter((f) => f.kind === 'never-measured').length;
  const outOfRange = flags.filter((f) => f.kind === 'out-of-range');

  return (
    <section className="card stack tight assessment">
      <span className="section-title">The read</span>

      <p className="prose small muted">
        {unmeasured === MARKERS.length
          ? 'Nothing measured yet, so there is nothing to read. Start anywhere — blood pressure first if you can.'
          : outOfRange.length > 0
            ? `${outOfRange.length} ${outOfRange.length === 1 ? 'number is outside its range' : 'numbers are outside their ranges'}. Worst first; work down, not across.`
            : 'Nothing is out of range. These are the gaps and the stale readings.'}
      </p>

      <ol className="flags">
        {flags.map((flag) => {
          const lever = BY_ID.get(flag.marker.levers[0]);
          const last = latest(readings, flag.marker.id);
          const toGo =
            flag.kind === 'out-of-range' && last
              ? nextBandLabel(flag.marker, last.value, heightCm, units)
              : null;
          return (
            <li key={flag.marker.id}>
              <Link to={`/markers/${flag.marker.id}`} className="flag-row">
                <span className={`dot ${flag.tone}`} aria-hidden="true" />
                <span style={{ minWidth: 0 }}>
                  <span className="flag-name">{flag.marker.name}</span>
                  <span className="flag-detail">
                    {flag.detail}
                    {toGo && <> · {toGo}</>}
                  </span>
                  {flag.kind === 'out-of-range' && lever && (
                    <span className="flag-lever">Biggest lever: {lever.name}</span>
                  )}
                </span>
                <span className="chev" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      {ok.length > 0 && (
        <p className="small muted">
          In range: {ok.map((m) => m.name.toLowerCase()).join(', ')}.
        </p>
      )}

      <p className="small muted" style={{ lineHeight: 1.6 }}>
        This is a shortlist, not a diagnosis. Blood pressure above its range is a conversation with
        a GP rather than a cue to change your shopping.
      </p>
    </section>
  );
}
