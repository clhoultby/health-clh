import { useState } from 'react';
import { formatBytes, ownUsage, usePersistence } from '../lib/persistence';

// Everything lives in this browser, which makes "clear your browsing data"
// a data-loss event and makes it impossible for anything outside the browser
// -- a future review, another device -- to see your numbers. Export is the
// answer to both.

const KEYS = ['health-clh.body.v1', 'health-clh.settings.v1', 'health-clh.log.v1'];

function snapshot(): string {
  const data: Record<string, unknown> = { format: 'health-clh/1', exportedAt: new Date().toISOString() };
  for (const key of KEYS) {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        data[key] = JSON.parse(raw);
      } catch {
        /* skip anything unparseable rather than export rubbish */
      }
    }
  }
  return JSON.stringify(data, null, 2);
}

export function DataCard() {
  const [state, setState] = useState<'idle' | 'copied' | 'importing' | 'bad'>('idle');
  const [draft, setDraft] = useState('');
  const storage = usePersistence();

  function copy() {
    navigator.clipboard.writeText(snapshot()).then(
      () => setState('copied'),
      () => setState('bad'),
    );
  }

  function download() {
    const blob = new Blob([snapshot()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health-clh-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function restore() {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(draft) as Record<string, unknown>;
    } catch {
      return setState('bad');
    }
    if (!parsed || parsed.format !== 'health-clh/1') return setState('bad');

    // Write the raw values and reload: every store already sanitises what it
    // reads, so the existing guards do the validating rather than a second
    // copy of the same checks here.
    for (const key of KEYS) {
      if (key in parsed) localStorage.setItem(key, JSON.stringify(parsed[key]));
      else localStorage.removeItem(key);
    }
    location.reload();
  }

  return (
    <section className="card stack tight">
      <span className="section-title">Your data</span>
      <p className="small muted">
        Everything is stored in this browser and nowhere else, so clearing your browsing data loses
        it. Export is both the backup and the way to show these numbers to anything outside this
        tab.
      </p>

      <div className="row">
        <button className="btn" onClick={copy}>
          {state === 'copied' ? 'Copied ✓' : 'Copy as JSON'}
        </button>
        <button className="btn" onClick={download}>
          Download
        </button>
      </div>

      {state === 'importing' ? (
        <>
          <textarea
            className="import"
            rows={4}
            placeholder="Paste an exported file here"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="row">
            <button className="btn" onClick={restore} disabled={draft.trim() === ''}>
              Replace everything
            </button>
            <button className="btn ghost" onClick={() => setState('idle')}>
              Cancel
            </button>
          </div>
          <p className="small muted">This overwrites your picks, ticks and readings.</p>
        </>
      ) : (
        <button className="link" onClick={() => setState('importing')}>
          Restore from an export
        </button>
      )}

      {state === 'bad' && <p className="small at-risk">That doesn't look like an export file.</p>}

      <Durability storage={storage} />
    </section>
  );
}

/**
 * Persistence only stops the *automatic* kind of deletion. Clearing your own
 * browsing data still wipes everything, and saying otherwise would be the
 * sort of reassurance that costs someone their history.
 */
function Durability({ storage }: { storage: ReturnType<typeof usePersistence> }) {
  if (!storage.supported) return null;
  const used = ownUsage(KEYS);

  return (
    <div className="stack tight" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
      <div className="row between">
        <span className="small muted">
          {storage.persisted ? 'Storage is protected from eviction' : 'Storage can be evicted'}
        </span>
        {storage.persisted && <span className="chip tone-good">Persistent</span>}
      </div>

      <span className="small muted">
        Your readings, picks and ticks come to {formatBytes(used)}
        {storage.quota ? `, against roughly ${formatBytes(storage.quota)} this browser allows` : ''}.
      </span>

      {!storage.persisted && (
        <>
          <button className="btn" onClick={() => storage.request()}>
            Ask the browser to keep it
          </button>
          {storage.granted === false && (
            <p className="small muted">
              The browser said no for now — they decide this themselves, mostly on how installed a
              site is. Adding this to your Home Screen usually changes the answer, and on iPhone it
              also exempts the site from Safari deleting storage after seven idle days.
            </p>
          )}
        </>
      )}

      <p className="small muted">
        Either way this only prevents automatic eviction. Clearing your browsing data yourself
        still erases everything, which is what the export above is for.
      </p>
    </div>
  );
}
