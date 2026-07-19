import React, { useMemo } from "react";

/**
 * Renders `text` with each word's background tinted according to its LIME
 * weight: positive weight (pushes toward Real/Positive) tints green,
 * negative weight (pushes toward Fake/Negative) tints red. Opacity scales
 * with |weight| so the strongest signal words stand out most.
 */
export default function HighlightedText({ text, explanation }) {
  const weightMap = useMemo(() => {
    const map = new Map();
    (explanation || []).forEach(({ word, weight }) => {
      map.set(word.toLowerCase(), weight);
    });
    return map;
  }, [explanation]);

  const maxAbs = useMemo(() => {
    if (!explanation || explanation.length === 0) return 1;
    return Math.max(...explanation.map((e) => Math.abs(e.weight)), 0.0001);
  }, [explanation]);

  const tokens = useMemo(() => (text || "").split(/(\s+)/), [text]);

  return (
    <p className="highlighted-text">
      {tokens.map((token, i) => {
        const clean = token.toLowerCase().replace(/[^a-z0-9']/g, "");
        const weight = weightMap.get(clean);
        if (weight === undefined || /^\s*$/.test(token)) {
          return <span key={i}>{token}</span>;
        }
        const intensity = Math.min(Math.abs(weight) / maxAbs, 1);
        const bg =
          weight > 0
            ? `rgba(76, 154, 106, ${0.18 + intensity * 0.45})`
            : `rgba(198, 93, 75, ${0.18 + intensity * 0.45})`;
        return (
          <span
            key={i}
            className="highlight-token"
            style={{ background: bg }}
            title={`weight ${weight.toFixed(3)}`}
          >
            {token}
          </span>
        );
      })}
    </p>
  );
}
