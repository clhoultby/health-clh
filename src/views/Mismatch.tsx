import { useState } from 'react';
import { assess, rankByRead } from '../lib/assess';
import { BY_ID, GOALS } from '../data/picks';
import { activePicks, canUnlock, type Settings } from '../lib/settings';
import type { Log } from '../lib/streak';
import type { Readings } from '../lib/readings';

/**
 * The reconciliation between what your numbers say and what you are actually
 * doing. A nudge you accept, never a swap that happens to you: habits you did
 * not choose do not stick, and markers wobble enough that auto-swapping would
 * churn the list faster than anything could become a habit.
 */
export function Mismatch({
  readings,
  log,
  settings,
  today,
  onActivate,
  onSwap,
}: {
  readings: Readings;
  log: Log;
  settings: Settings;
  today: string;
  onActivate: (id: string) => void;
  onSwap: (outId: string, inId: string) => void;
}) {
  const [choosing, setChoosing] = useState(false);

  const flags = assess(readings, today, settings.heightCm);
  const worst = flags.find((f) => f.kind === 'out-of-range');
  if (!worst || !settings.onboarded) return null;

  const ranked = rankByRead(flags, GOALS[settings.goal ?? 'longevity'].order);
  const best = ranked.find((id) => !(id in settings.addedAt));
  const pick = best ? BY_ID.get(best) : undefined;

  // Everything the read recommends is already on the list. Nothing to say.
  if (!pick) return null;

  const unlocked = canUnlock(settings, log, today);
  const current = activePicks(settings);

  return (
    <section className="card stack tight mismatch">
      <span className="section-title">Worth a swap</span>
      <p className="prose">
        Your worst number is <strong>{worst.marker.name.toLowerCase()}</strong>. The pick most
        likely to move it — <strong>{pick.name}</strong> — isn't one of yours.
      </p>

      {choosing ? (
        <>
          {/* Deliberate: churn shouldn't also earn you an extra pick. */}
          <p className="small muted">
            Which one does it replace? Swapping restarts the fortnight, so the next unlock is a
            clear two weeks away.
          </p>
          <div className="stack tight">
            {current.map((out) => (
              <button
                key={out.id}
                className="btn"
                onClick={() => {
                  onSwap(out.id, pick.id);
                  setChoosing(false);
                }}
              >
                Replace {out.habit}
              </button>
            ))}
            <button className="btn ghost" onClick={() => setChoosing(false)}>
              Cancel
            </button>
          </div>
        </>
      ) : unlocked ? (
        <button className="btn primary wide" onClick={() => onActivate(pick.id)}>
          Add {pick.habit} — you've earned a new pick
        </button>
      ) : (
        <button className="btn wide" onClick={() => setChoosing(true)}>
          Swap it in
        </button>
      )}

      {worst.marker.id === 'bp' && (
        <p className="small muted" style={{ lineHeight: 1.6 }}>
          Worth saying plainly: readings this high over a week of mornings are a GP conversation.
          The pick is worth doing regardless — it is not the answer to this on its own.
        </p>
      )}
    </section>
  );
}
