/**
 * SignalChips.jsx
 * Compact scannable summary of the top LIME word signals.
 *
 * Props
 *   explanation  [{word, weight}]  Full LIME output from the backend
 *   limit        number            How many chips per direction (default 5)
 *
 * Positive weight → pushed model toward Real / Positive → green chip
 * Negative weight → pushed model toward Fake / Negative → red chip
 *
 * The top signals are ranked by |weight| so the strongest words appear first.
 */
import React, { useMemo } from 'react';
import './SignalChips.css';

export default function SignalChips({ explanation, limit = 5 }) {
  const { positive, negative } = useMemo(() => {
    if (!explanation?.length) return { positive: [], negative: [] };
    const sorted = [...explanation].sort(
      (a, b) => Math.abs(b.weight) - Math.abs(a.weight)
    );
    return {
      positive: sorted.filter((e) => e.weight > 0).slice(0, limit),
      negative: sorted.filter((e) => e.weight < 0).slice(0, limit),
    };
  }, [explanation, limit]);

  if (!positive.length && !negative.length) return null;

  return (
    <div className="signal-chips">
      {positive.length > 0 && (
        <div className="signal-chips__row">
          <span className="signal-chips__label signal-chips__label--pos">
            ▲ Real / Positive
          </span>
          {positive.map(({ word, weight }) => (
            <span
              key={word}
              className="signal-chip signal-chip--pos"
              title={`LIME weight: +${weight.toFixed(3)}`}
            >
              {word}
            </span>
          ))}
        </div>
      )}
      {negative.length > 0 && (
        <div className="signal-chips__row">
          <span className="signal-chips__label signal-chips__label--neg">
            ▼ Fake / Negative
          </span>
          {negative.map(({ word, weight }) => (
            <span
              key={word}
              className="signal-chip signal-chip--neg"
              title={`LIME weight: ${weight.toFixed(3)}`}
            >
              {word}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
