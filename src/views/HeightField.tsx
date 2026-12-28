import { useState } from 'react';
import type { Units } from '../lib/readings';

const CM_PER_IN = 2.54;
const MIN_CM = 100;
const MAX_CM = 250;

/**
 * Height is a parameter, not a marker: entered once, no trend, no chart.
 * It exists to turn waist into waist-to-height ratio, which is the measure
 * NICE actually prefers.
 */
export function HeightField({
  heightCm,
  units,
  onHeight,
}: {
  heightCm: number | null;
  units: Units;
  onHeight: (cm: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  const imperial = units === 'imperial';
  const unit = imperial ? 'in' : 'cm';
  const shown =
    draft ??
    (heightCm === null ? '' : (imperial ? heightCm / CM_PER_IN : heightCm).toFixed(imperial ? 1 : 0));

  function commit(raw: string) {
    const trimmed = raw.trim();
    if (trimmed === '') {
      setDraft(null);
      setRejected(false);
      return onHeight(null);
    }

    const cm = imperial ? Number(trimmed) * CM_PER_IN : Number(trimmed);
    if (!Number.isFinite(cm) || cm < MIN_CM || cm > MAX_CM) {
      setRejected(true);
      return;
    }

    setDraft(null);
    setRejected(false);
    onHeight(cm);
  }

  return (
    <div className="card stack tight" style={{ padding: 12 }}>
      <label className="row" style={{ gap: 10 }}>
        <span className="small muted" style={{ flex: '0 0 auto' }}>
          Height
        </span>
        <input
          type="number"
          inputMode="decimal"
          step={imperial ? '0.5' : '1'}
          placeholder={imperial ? 'e.g. 70' : 'e.g. 178'}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
        <span className="unit muted">{unit}</span>
      </label>

      {rejected ? (
        <p className="small at-risk">
          Expected between {imperial ? Math.round(MIN_CM / CM_PER_IN) : MIN_CM} and{' '}
          {imperial ? Math.round(MAX_CM / CM_PER_IN) : MAX_CM} {unit}.
        </p>
      ) : (
        <p className="small muted">
          {heightCm === null
            ? 'Set once. It switches waist to waist-to-height ratio, which predicts risk better than either waist or BMI alone.'
            : // One decimal either way, so this matches the waist card's bands
              // rather than rounding 90.5 up to 91 and disagreeing with it.
              `Waist target: under ${(imperial ? (heightCm * 0.5) / CM_PER_IN : heightCm * 0.5).toFixed(1)} ${unit} — half your height.`}
        </p>
      )}
    </div>
  );
}
