import React from "react";

/**
 * A horizontal split bar showing two competing probabilities, e.g.
 * Fake 23% | Real 77%. leftLabel is the "negative" class (Fake/Negative),
 * rightLabel is the "positive" class (Real/Positive), matching the
 * verified (green) / disputed (red) color scheme used throughout the app.
 */
export default function ConfidenceBar({
  leftLabel,
  rightLabel,
  leftPct,
  rightPct,
}) {
  return (
    <div className="confidence-bar">
      <div className="confidence-bar__labels">
        <span className="confidence-bar__label confidence-bar__label--left">
          {leftLabel} <b>{leftPct.toFixed(1)}%</b>
        </span>
        <span className="confidence-bar__label confidence-bar__label--right">
          <b>{rightPct.toFixed(1)}%</b> {rightLabel}
        </span>
      </div>
      <div className="confidence-bar__track">
        <div
          className="confidence-bar__fill confidence-bar__fill--left"
          style={{ width: `${leftPct}%` }}
        />
        <div
          className="confidence-bar__fill confidence-bar__fill--right"
          style={{ width: `${rightPct}%` }}
        />
      </div>
    </div>
  );
}
