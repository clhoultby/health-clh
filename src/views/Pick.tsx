import { BackLink, GradeChip, SiteFooter } from '../components';
import { canUnlock, UNLOCK_WINDOW, type Settings } from '../lib/settings';
import { GRADES, type Pick } from '../data/picks';
import { markersMovedBy } from '../data/markers';
import { Link } from '../router';
import { atRisk, settledAttainment, isDone, weekCount, type Log } from '../lib/streak';

/** The numbers this pick is wired to, so the card closes its own loop. */
function MovesMarkers({ pickId }: { pickId: string }) {
  const markers = markersMovedBy(pickId);
  if (markers.length === 0) return null;

  return (
    <section className="stack tight">
      <h2 className="section-title">What it should move</h2>
      <p className="prose muted small">
        If this is working, these are where it shows up — and if they don't move in a few months,
        that is information too.
      </p>
      <div className="row wrap" style={{ gap: 8 }}>
        {markers.map((marker) => (
          <Link key={marker.id} to={`/markers/${marker.id}`} className="chip link-chip">
            {marker.name} ›
          </Link>
        ))}
      </div>
    </section>
  );
}

/** "Just started" until there is enough history for a percentage to mean much. */
function attained(log: Log, pick: Pick, today: string, since: string): string {
  const { share, days } = settledAttainment(log, pick.id, pick.target, today, since, UNLOCK_WINDOW);
  return days < 3 ? 'Just started' : `${Math.round(share * 100)}% over ${days} days`;
}

export function PickView({
  pick,
  log,
  settings,
  today,
  onToggle,
  onActivate,
}: {
  pick: Pick;
  log: Log;
  settings: Settings;
  today: string;
  onToggle: () => void;
  onActivate: () => void;
}) {
  const ticked = isDone(log, pick.id, today);
  const active = pick.id in settings.addedAt;
  const since = settings.addedAt[pick.id];
  const unlocked = canUnlock(settings, log, today);

  return (
    <main className="page">
      <BackLink to="/picks">All picks</BackLink>

      <header className="masthead" style={{ marginTop: 14 }}>
        <span className="eyebrow">{pick.category}</span>
        <h1>{pick.name}</h1>
        <div className="row wrap" style={{ marginTop: 6 }}>
          <GradeChip grade={pick.grade} />
          <span className="small muted">{GRADES[pick.grade].blurb}</span>
        </div>
      </header>

      <div className="stack loose">
        <p className="claim-box">{pick.claim}</p>

        <section className="stack tight">
          <h2 className="section-title">The dose</h2>
          <p className="prose">{pick.dose}</p>
        </section>

        <section className="stack tight">
          <h2 className="section-title">Why it wins</h2>
          <div>
            {pick.why.map((para) => (
              <p key={para.slice(0, 32)} className="prose">
                {para}
              </p>
            ))}
          </div>
        </section>

        <MovesMarkers pickId={pick.id} />

        <section className="stack tight">
          <h2 className="section-title">The evidence</h2>
          <ul className="sources">
            {pick.evidence.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span>{source.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="stack tight">
          <h2 className="section-title">Runners-up</h2>
          <ul className="runners">
            {pick.runnersUp.map((other) => (
              <li key={other.name}>
                <strong>{other.name}</strong>
                <p>{other.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="stack tight">
          <h2 className="section-title">What would change this pick</h2>
          <p className="prose muted">{pick.changeMyMind}</p>
        </section>

        <section className="card stack tight">
          {active ? (
            <>
              <span className={`small${atRisk(log, pick.id, today, since) ? ' at-risk' : ' muted'}`}>
                {atRisk(log, pick.id, today, since)
                  ? 'Missed yesterday. The rule is never miss twice.'
                  : pick.target.per === 'week'
                    ? `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`
                    : attained(log, pick, today, since)}
              </span>
              <button className={`btn wide${ticked ? '' : ' primary'}`} onClick={onToggle}>
                {ticked ? 'Done today ✓ — tap to undo' : 'Tick off for today'}
              </button>
            </>
          ) : (
            <>
              <span className="small muted">
                {unlocked
                  ? "You've earned a new pick. This one is available."
                  : 'Not one of yours yet. Hold the picks you have and this unlocks in time.'}
              </span>
              {unlocked && (
                <button className="btn wide primary" onClick={onActivate}>
                  Add to my picks
                </button>
              )}
            </>
          )}
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
