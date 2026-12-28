import { useState } from 'react';
import { assess, spareSlots, uncoveredLever } from '../lib/assess';
import { BY_ID } from '../data/picks';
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
  onDismiss,
}: {
  readings: Readings;
  log: Log;
  settings: Settings;
  today: string;
  onActivate: (id: string) => void;
  onSwap: (outId: string, inId: string) => void;
  onDismiss: (id: string) => void;
}) {
  const [choosing, setChoosing] = useState(false);

  if (!settings.onboarded) return null;

  const flags = assess(readings, today, settings.heightCm);
  const found = uncoveredLever(flags, Object.keys(settings.addedAt), settings.dismissed);

  // Every bad number already has its top lever on the list, or you've said no
  // to the ones that don't. Either way there is nothing left to propose.
  if (!found) return null;

  const pick = BY_ID.get(found.pickId);
  if (!pick) return null;
  const worst = found.flag;

  const unlocked = canUnlock(settings, log, today);
  // Only picks that aren't covering a bad number themselves. Trading one
  // lever for another moves the gap rather than closing it.
  const spare = spareSlots(flags, Object.keys(settings.addedAt));
  const current = activePicks(settings).filter((p) => spare.includes(p.id));

  // Every slot is already on a lever for something that's out of range.
  // There is no swap worth making, so say nothing.
  if (current.length === 0 && !unlocked) return null;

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
      ) : (
        <>
          {unlocked ? (
            <button className="btn primary wide" onClick={() => onActivate(pick.id)}>
              Add {pick.habit} — you've earned a new pick
            </button>
          ) : (
            <button className="btn wide" onClick={() => setChoosing(true)}>
              Swap it in
            </button>
          )}
          <button className="link" onClick={() => onDismiss(pick.id)}>
            Not this one — stop suggesting it
          </button>
        </>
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
