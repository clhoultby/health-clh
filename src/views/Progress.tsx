import { useState } from 'react';
import { dayCount, GradeChip, Masthead, SiteFooter, streakLabel } from '../components';
import { PICKS } from '../data/picks';
import { adherence, bestStreak, currentStreak, isDone, recentDays, weekCount, type Log } from '../lib/streak';
import { Link } from '../router';

const WINDOW = 30;

export function ProgressView({
  log,
  today,
  onClear,
}: {
  log: Log;
  today: string;
  onClear: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  // Oldest first, so the grid reads left to right like a calendar.
  const days = recentDays(today, WINDOW).reverse();
  const overall =
    PICKS.reduce((sum, p) => sum + adherence(log, p.id, today, WINDOW), 0) / PICKS.length;

  return (
    <main className="page">
      <Masthead title="Progress" sub={`The last ${WINDOW} days, per pick.`} />

      <div className="card stack tight" style={{ marginBottom: 20 }}>
        <span className="section-title">Overall adherence</span>
        <span className="stat big">{Math.round(overall * 100)}%</span>
        <span className="small muted">
          Across all {PICKS.length} picks over {WINDOW} days. Nobody hits 100%, and chasing it is
          how people quit.
        </span>
      </div>

      <div className="stack">
        {PICKS.map((pick) => (
          <section key={pick.id} className="card stack tight">
            <div className="row between">
              <Link to={`/picks/${pick.id}`} style={{ textDecoration: 'none' }}>
                <span className="eyebrow">{pick.category}</span>
                <span style={{ display: 'block', fontWeight: 600 }}>{pick.habit}</span>
              </Link>
              <GradeChip grade={pick.grade} />
            </div>

            <div className="dots" aria-hidden="true">
              {days.map((day) => (
                <i key={day} className={isDone(log, pick.id, day) ? 'on' : ''} />
              ))}
            </div>

            <div className="row between small muted">
              <span>
                {pick.target.per === 'week'
                  ? `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`
                  : streakLabel(currentStreak(log, pick.id, today))}
              </span>
              <span>
                {Math.round(adherence(log, pick.id, today, WINDOW) * 100)}% · best{' '}
                {dayCount(bestStreak(log, pick.id))}
              </span>
            </div>
          </section>
        ))}
      </div>

      <div className="stack tight" style={{ marginTop: 26 }}>
        {confirming ? (
          <>
            <p className="small muted">
              This wipes every tick on this device. There is no backup and no undo.
            </p>
            <div className="row">
              <button
                className="btn"
                onClick={() => {
                  onClear();
                  setConfirming(false);
                }}
              >
                Yes, erase it
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <button className="btn ghost" onClick={() => setConfirming(true)}>
            Erase all history
          </button>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
