import { BackLink, GradeChip, SiteFooter, streakLabel } from '../components';
import { GRADES, type Pick } from '../data/picks';
import { currentStreak, isDone, weekCount, type Log } from '../lib/streak';

export function PickView({
  pick,
  log,
  today,
  onToggle,
}: {
  pick: Pick;
  log: Log;
  today: string;
  onToggle: () => void;
}) {
  const ticked = isDone(log, pick.id, today);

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
          <div className="row between">
            <span className="small muted">
              {pick.target.per === 'week'
                ? `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`
                : streakLabel(currentStreak(log, pick.id, today))}
            </span>
          </div>
          <button className={`btn wide${ticked ? '' : ' primary'}`} onClick={onToggle}>
            {ticked ? 'Done today ✓ — tap to undo' : 'Tick off for today'}
          </button>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
