import { useState } from 'react';
import { dayCount, GradeChip, Masthead, SiteFooter } from '../components';
import { adherence, atRisk, bestStreak, isDone, recentDays, weekCount, type Log } from '../lib/streak';
import { Link } from '../router';
import { ReminderCard } from './Reminder';
import { DataCard } from './Data';
import { activePicks, type Settings } from '../lib/settings';

const WINDOW = 30;

export function ProgressView({
  log,
  settings,
  today,
  onClear,
}: {
  log: Log;
  settings: Settings;
  today: string;
  onClear: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const picks = activePicks(settings);

  // Oldest first, so the grid reads left to right like a calendar.
  const days = recentDays(today, WINDOW).reverse();
  const overall = picks.length
    ? picks.reduce((sum, p) => sum + adherence(log, p.id, today, WINDOW), 0) / picks.length
    : 0;

  return (
    <main className="page">
      <Masthead title="Progress" sub={`The last ${WINDOW} days, per pick.`} />

      <div className="card stack tight" style={{ marginBottom: 20 }}>
        <span className="section-title">Overall adherence</span>
        <span className="stat big">{Math.round(overall * 100)}%</span>
        <span className="small muted">
          Across your {picks.length} {picks.length === 1 ? 'pick' : 'picks'} over {WINDOW} days.
          Nobody hits 100%. What matters is never missing twice in a row.
        </span>
      </div>

      <div className="stack">
        {picks.map((pick) => (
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
              <span className={atRisk(log, pick.id, today, settings.addedAt[pick.id]) ? 'at-risk' : undefined}>
                {atRisk(log, pick.id, today, settings.addedAt[pick.id])
                  ? 'Missed yesterday'
                  : pick.target.per === 'week'
                    ? `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`
                    : 'On track'}
              </span>
              <span>
                {Math.round(adherence(log, pick.id, today, WINDOW) * 100)}% · longest run{' '}
                {dayCount(bestStreak(log, pick.id))}
              </span>
            </div>
          </section>
        ))}
      </div>

      <div className="stack" style={{ marginTop: 26 }}>
        <ReminderCard />
        <DataCard />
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
