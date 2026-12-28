import { HabitRow, Masthead, Meter, SiteFooter } from '../components';
import { PICKS, type Pick } from '../data/picks';
import { Link } from '../router';
import {
  activeIds,
  activePicks,
  canUnlock,
  daysToNextWindow,
  holding,
  UNLOCK_THRESHOLD,
  UNLOCK_WINDOW,
  type Settings,
} from '../lib/settings';
import { atRisk, missedInARow, settledAttainment, isDone, weekCount, type Log } from '../lib/streak';

function readableDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** What to show under a habit: the warning if there is one, else progress. */
function status(log: Log, pick: Pick, today: string, since: string): { text: string; risk: boolean } {
  if (atRisk(log, pick.id, today, since)) return { text: 'Missed yesterday — not twice', risk: true };
  if (pick.target.per === 'week') {
    return { text: `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`, risk: false };
  }
  const { share, days } = settledAttainment(log, pick.id, pick.target, today, since, UNLOCK_WINDOW);
  // Under three days there is no trend to report, only a number that misleads.
  if (days < 3) return { text: 'Just started', risk: false };
  return { text: `${Math.round(share * 100)}% over ${days} days`, risk: false };
}

export function TodayView({
  log,
  settings,
  today,
  onToggle,
}: {
  log: Log;
  settings: Settings;
  today: string;
  onToggle: (id: string) => void;
}) {
  const active = activePicks(settings);
  const done = active.filter((p) => isDone(log, p.id, today)).length;

  return (
    <main className="page">
      <Masthead title="Today" sub={readableDate(today)} />

      <div className="stack tight" style={{ marginBottom: 22 }}>
        <div className="row between">
          <span className="small muted">
            <span className="stat">{done}</span> of {active.length} done
          </span>
          {done === active.length && active.length > 0 && (
            <span className="small" style={{ color: 'var(--accent)' }}>That's the day.</span>
          )}
        </div>
        <Meter value={done} max={active.length} />
      </div>

      <div className="stack tight">
        {active.map((pick) => {
          const { text, risk } = status(log, pick, today, settings.addedAt[pick.id]);
          return (
            <HabitRow
              key={pick.id}
              pick={pick}
              done={isDone(log, pick.id, today)}
              meta={`${pick.doseShort} · ${text}`}
              risk={risk}
              onToggle={() => onToggle(pick.id)}
            />
          );
        })}
      </div>

      <UnlockCard log={log} settings={settings} today={today} />

      <SiteFooter />
    </main>
  );
}

function UnlockCard({ log, settings, today }: { log: Log; settings: Settings; today: string }) {
  const ready = canUnlock(settings, log, today);
  const waiting = daysToNextWindow(settings, today);
  // Only mention adherence once something has actually been missed. On day one
  // nothing is "back above" anything.
  const slipping = activePicks(settings).some(
    (p) => missedInARow(log, p.id, today, settings.addedAt[p.id]) > 0,
  );

  if (activeIds(settings).length >= PICKS.length) return null;

  return (
    <div className={`unlock${ready ? ' ready' : ''}`} style={{ marginTop: 20 }}>
      {ready ? (
        <>
          <p className="prose" style={{ marginBottom: 10 }}>
            You've held all three for {UNLOCK_WINDOW} days. A fourth pick is yours.
          </p>
          <Link to="/picks" className="btn primary" style={{ textDecoration: 'none' }}>
            Choose the next one
          </Link>
        </>
      ) : waiting > 0 ? (
        <p className="small muted">
          Next pick unlocks in {waiting} {waiting === 1 ? 'day' : 'days'}
          {slipping ? `, if everything is back above ${Math.round(UNLOCK_THRESHOLD * 100)}%.` : '.'}
        </p>
      ) : (
        <p className="small muted">
          The window is up. A new pick unlocks as soon as all of these are back above{' '}
          {Math.round(UNLOCK_THRESHOLD * 100)}% over {UNLOCK_WINDOW} days.
        </p>
      )}
    </div>
  );
}
