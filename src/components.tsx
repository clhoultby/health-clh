import { GRADES, type Grade, type Pick } from './data/picks';
import { Link } from './router';

/** "3-day streak" / "1 day" -- never "1 days" or "0-day streak". */
export function streakLabel(days: number): string {
  if (days === 0) return 'No streak yet';
  return `${days}-day streak`;
}

export function dayCount(days: number): string {
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function GradeChip({ grade }: { grade: Grade }) {
  return (
    <span className={`chip ${grade}`} title={GRADES[grade].blurb}>
      {GRADES[grade].label}
    </span>
  );
}

export function Masthead({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="masthead">
      <h1>{title}</h1>
      {sub && <p className="sub">{sub}</p>}
    </header>
  );
}

export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="meter" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

function CheckIcon({ ticked }: { ticked: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      {ticked ? (
        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <circle cx="12" cy="12" r="8" opacity="0.4" />
      )}
    </svg>
  );
}

/** One row of the daily checklist. */
export function HabitRow({
  pick,
  done,
  meta,
  onToggle,
}: {
  pick: Pick;
  done: boolean;
  meta: string;
  onToggle: () => void;
}) {
  return (
    <div className={`card habit${done ? ' done' : ''}`}>
      <button
        className="tick"
        aria-pressed={done}
        aria-label={`${done ? 'Untick' : 'Tick'} ${pick.habit}`}
        onClick={onToggle}
      >
        <CheckIcon ticked={done} />
      </button>
      <Link to={`/picks/${pick.id}`} className="body">
        <span style={{ minWidth: 0 }}>
          <span className="eyebrow">{pick.category}</span>
          <span className="name" style={{ display: 'block' }}>
            {pick.habit}
          </span>
          <span className="meta">{meta}</span>
        </span>
        <span className="chev" aria-hidden="true">
          ›
        </span>
      </Link>
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="back">
      <span aria-hidden="true">‹</span> {children}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <p>
        Not medical advice. Every pick here is a reading of published research, not a recommendation
        for you — talk to a doctor before changing medication, supplements or training if you have a
        condition that matters.
      </p>
    </footer>
  );
}
