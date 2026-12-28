import { useState } from 'react';
import { GradeChip, SiteFooter } from '../components';
import { BY_ID, GOALS, HIGH_LEVERAGE, PICKS, type Goal } from '../data/picks';
import { STARTING_PICKS, UNLOCK_WINDOW } from '../lib/settings';

export function OnboardingView({
  rankFor,
  fromRead,
  onStart,
}: {
  /** Full ordering of pick ids for a goal, read-aware where readings exist. */
  rankFor: (goal: Goal) => string[];
  /** Whether that ordering is driven by actual readings rather than the goal. */
  fromRead: boolean;
  onStart: (ids: string[], goal: Goal | null) => void;
}) {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [chosen, setChosen] = useState<string[] | null>(null);

  if (goal === null || chosen === null) {
    return (
      <GoalStep
        onPick={(g) => {
          setGoal(g);
          setChosen(rankFor(g).slice(0, STARTING_PICKS));
        }}
      />
    );
  }

  return (
    <PickStep
      goal={goal}
      order={rankFor(goal)}
      fromRead={fromRead}
      chosen={chosen}
      setChosen={setChosen}
      onBack={() => setChosen(null)}
      onStart={() => onStart(chosen, goal)}
    />
  );
}

function GoalStep({ onPick }: { onPick: (goal: Goal) => void }) {
  return (
    <main className="page">
      <header className="masthead">
        <h1>What are you actually after?</h1>
        <p className="sub">
          The {PICKS.length} picks are not equal, and which ones carry the weight depends on this.
          You can change it later.
        </p>
      </header>

      <div className="stack">
        {(Object.keys(GOALS) as Goal[]).map((goal) => (
          <button key={goal} className="card choice" onClick={() => onPick(goal)}>
            <span className="choice-name" style={{ fontSize: '1.05rem' }}>
              {GOALS[goal].label}
            </span>
            <span className="small muted" style={{ lineHeight: 1.55 }}>
              {GOALS[goal].blurb}
            </span>
          </button>
        ))}
      </div>

      <SiteFooter />
    </main>
  );
}

function PickStep({
  goal,
  order,
  fromRead,
  chosen,
  setChosen,
  onBack,
  onStart,
}: {
  goal: Goal;
  order: string[];
  fromRead: boolean;
  chosen: string[];
  setChosen: (ids: string[]) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  const ordered = order.flatMap((id) => BY_ID.get(id) ?? []);
  const full = chosen.length === STARTING_PICKS;

  function toggle(id: string) {
    if (chosen.includes(id)) setChosen(chosen.filter((x) => x !== id));
    else if (!full) setChosen([...chosen, id]);
  }

  return (
    <main className="page">
      <button className="back" onClick={onBack}>
        <span aria-hidden="true">‹</span> {GOALS[goal].label}
      </button>

      <header className="masthead" style={{ marginTop: 14 }}>
        <h1>Start with three</h1>
        <p className="sub">
          Taking all {PICKS.length} on at once is the single most reliable way to be doing none of
          them by February.
        </p>
      </header>

      <p className="prose muted" style={{ marginBottom: 16 }}>
        {fromRead
          ? 'These are ordered by what your own numbers say, not by a goal — the picks that move the readings currently outside their ranges come first.'
          : `These are ordered by how much they matter for ${GOALS[goal].phrase}.`}{' '}
        The top three are already chosen. Hold them at 80% for {UNLOCK_WINDOW} days and a fourth
        unlocks.
      </p>

      {full && (
        <p className="small muted" style={{ marginBottom: 12 }}>
          Three chosen. Untick one to swap it for another.
        </p>
      )}

      <div className="stack tight">
        {ordered.map((pick, i) => {
          const on = chosen.includes(pick.id);
          return (
            <button
              key={pick.id}
              className={`card choice${on ? ' selected' : ''}`}
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(pick.id)}
            >
              <span className="row between">
                <span className="eyebrow">{pick.category}</span>
                <span className="row" style={{ gap: 6 }}>
                  {i < HIGH_LEVERAGE && <span className="chip high-chip">High leverage</span>}
                  <GradeChip grade={pick.grade} />
                </span>
              </span>
              <span className="choice-name">{pick.name}</span>
              <span className="small muted">{pick.doseShort}</span>
            </button>
          );
        })}
      </div>

      <div className="sticky-cta">
        <button className="btn primary wide" disabled={!full} onClick={onStart}>
          {full ? 'Start with these three' : `Choose ${STARTING_PICKS - chosen.length} more`}
        </button>
      </div>

      <SiteFooter />
    </main>
  );
}
