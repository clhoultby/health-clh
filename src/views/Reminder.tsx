import { useCallback, useEffect, useState } from 'react';
import { disablePush, enablePush, isSubscribed, needsHomeScreen, pushSupported, updateHour } from '../lib/push';

const DEFAULT_HOUR = 8;

/** Turning the daily nudge on for this device, and choosing when it lands. */
export function ReminderCard() {
  const [on, setOn] = useState<boolean | null>(null);
  const [hour, setHour] = useState(DEFAULT_HOUR);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    isSubscribed().then(setOn, () => setOn(false));
  }, []);

  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  if (on === null) return null;

  if (!pushSupported()) {
    return (
      <section className="card stack tight">
        <span className="section-title">Daily reminder</span>
        <p className="small muted">
          {needsHomeScreen()
            ? 'On iPhone, add this site to your Home Screen first — Safari only allows notifications for installed sites.'
            : 'This browser cannot show notifications.'}
        </p>
      </section>
    );
  }

  return (
    <section className="card stack tight">
      <div className="row between">
        <span className="section-title">Daily reminder</span>
        {on && <span className="chip active-chip">On</span>}
      </div>

      <p className="small muted">
        One nudge a day, on this device. Nothing is sent anywhere else — the server stores the push
        address your browser issued, the hour, and your timezone.
      </p>

      <label className="row" style={{ gap: 10, alignItems: 'center' }}>
        <span className="small muted" style={{ flex: '0 0 auto' }}>
          At
        </span>
        <select
          value={hour}
          disabled={busy}
          onChange={(e) => {
            const next = Number(e.target.value);
            setHour(next);
            if (on) run(() => updateHour(next));
          }}
        >
          {Array.from({ length: 24 }, (_, h) => (
            <option key={h} value={h}>
              {String(h).padStart(2, '0')}:00
            </option>
          ))}
        </select>
      </label>

      {error && <p className="small at-risk">{error}</p>}

      <button
        className={`btn wide${on ? '' : ' primary'}`}
        disabled={busy}
        onClick={() =>
          run(async () => {
            if (on) {
              await disablePush();
              setOn(false);
            } else {
              await enablePush(hour);
              setOn(true);
            }
          })
        }
      >
        {busy ? 'Just a moment…' : on ? 'Turn the reminder off' : 'Turn the reminder on'}
      </button>
    </section>
  );
}
