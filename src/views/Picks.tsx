import { GradeChip, Masthead, SiteFooter } from '../components';
import { BY_ID, GOALS, GRADES, HIGH_LEVERAGE, PICKS, picksForGoal, type Goal } from '../data/picks';
import { Link } from '../router';
import { canUnlock, UNLOCK_WINDOW, type Settings } from '../lib/settings';
import type { Log } from '../lib/streak';

export function PicksView({
  log,
  settings,
  today,
  onActivate,
  onGoal,
  recommended,
}: {
  log: Log;
  settings: Settings;
  today: string;
  onActivate: (id: string) => void;
  onGoal: (goal: Goal) => void;
  /** Read-driven ordering, when any reading is out of range. */
  recommended: string[] | null;
}) {
  const unlocked = canUnlock(settings, log, today);
  const ordered = picksForGoal(settings.goal);

  // The unlock suggestion comes from your numbers where there are any, and
  // falls back to the goal ranking where there are not.
  const nextUp = (recommended ?? ordered.map((p) => p.id)).find((id) => !(id in settings.addedAt));
  const suggestion = nextUp ? BY_ID.get(nextUp) : undefined;

  return (
    <main className="page">
      <Masthead
        title="The picks"
        sub="One per category. Each card names the study it rests on, and what would change it."
      />

      <div className="stack tight" style={{ marginBottom: 18 }}>
        <span className="section-title">Ranked for</span>
        <div className="segmented wide">
          {(Object.keys(GOALS) as Goal[]).map((goal) => (
            <button
              key={goal}
              className={settings.goal === goal ? 'selected' : ''}
              onClick={() => onGoal(goal)}
            >
              {GOALS[goal].label}
            </button>
          ))}
        </div>
        {settings.goal && <p className="small muted">{GOALS[settings.goal].blurb}</p>}
      </div>

      {unlocked && (
        <div className="unlock ready stack tight" style={{ marginBottom: 18 }}>
          {suggestion ? (
            <>
              <p className="small">
                A pick is unlocked.{' '}
                {recommended
                  ? 'Based on your readings, this is the one that would move the most:'
                  : 'Next by leverage for your goal:'}
              </p>
              <strong>{suggestion.name}</strong>
              <button className="btn primary" onClick={() => onActivate(suggestion.id)}>
                Add {suggestion.habit}
              </button>
              <p className="small muted">Or choose any other below.</p>
            </>
          ) : (
            <p className="small">A pick is unlocked. Add one from below.</p>
          )}
        </div>
      )}

      <div className="stack">
        {ordered.map((pick, i) => {
          const active = pick.id in settings.addedAt;
          const high = settings.goal !== null && i < HIGH_LEVERAGE;
          return (
            <div key={pick.id} className="card pick-link">
              <Link to={`/picks/${pick.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                <div className="row between">
                  <span className="eyebrow">{pick.category}</span>
                  <span className="row" style={{ gap: 6 }}>
                    {active && <span className="chip active-chip">Active</span>}
                    {high && !active && <span className="chip high-chip">High leverage</span>}
                    <GradeChip grade={pick.grade} />
                  </span>
                </div>
                <h2>{pick.name}</h2>
                <p className="claim">{pick.claim}</p>
              </Link>

              {!active && unlocked && (
                <button
                  className="btn wide"
                  style={{ marginTop: 12 }}
                  onClick={() => onActivate(pick.id)}
                >
                  Add to my picks
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="small muted" style={{ marginTop: 20, lineHeight: 1.6 }}>
        Everything here stays readable whether or not it's one of yours. Picks unlock one at a time,
        after {UNLOCK_WINDOW} days of holding the ones you already have.
      </p>

      <p className="small muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
        The grade describes the evidence, not the size of the effect.{' '}
        <strong>{GRADES.strong.label}</strong> is {GRADES.strong.blurb.toLowerCase()}{' '}
        <strong>{GRADES.moderate.label}</strong> is {GRADES.moderate.blurb.toLowerCase()}{' '}
        <strong>{GRADES.emerging.label}</strong> is {GRADES.emerging.blurb.toLowerCase()}
      </p>

      <SiteFooter />
    </main>
  );
}
