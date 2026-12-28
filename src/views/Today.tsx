import { HabitRow, Masthead, Meter, SiteFooter, streakLabel } from '../components';
import { PICKS } from '../data/picks';
import { currentStreak, isDone, weekCount, type Log } from '../lib/streak';

function readableDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export function TodayView({
  log,
  today,
  onToggle,
}: {
  log: Log;
  today: string;
  onToggle: (id: string) => void;
}) {
  const done = PICKS.filter((p) => isDone(log, p.id, today)).length;

  return (
    <main className="page">
      <Masthead title="Today" sub={readableDate(today)} />

      <div className="stack tight" style={{ marginBottom: 22 }}>
        <div className="row between">
          <span className="small muted">
            <span className="stat">{done}</span> of {PICKS.length} done
          </span>
          {done === PICKS.length && <span className="small" style={{ color: 'var(--accent)' }}>All of them.</span>}
        </div>
        <Meter value={done} max={PICKS.length} />
      </div>

      <div className="stack tight">
        {PICKS.map((pick) => {
          const ticked = isDone(log, pick.id, today);

          // Daily picks get a streak; weekly ones get a count, because a
          // streak on a three-a-week habit means nothing.
          let progress: string;
          if (pick.target.per === 'week') {
            progress = `${weekCount(log, pick.id, today)} of ${pick.target.times} this week`;
          } else {
            progress = streakLabel(currentStreak(log, pick.id, today));
          }

          return (
            <HabitRow
              key={pick.id}
              pick={pick}
              done={ticked}
              meta={`${pick.doseShort} · ${progress}`}
              onToggle={() => onToggle(pick.id)}
            />
          );
        })}
      </div>

      <SiteFooter />
    </main>
  );
}
